import { randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import net from "node:net";
import path from "node:path";

import { app } from "electron";
import { logger } from "./logger";
import { resolveHydraGameForProcess } from "./screenshots/foreground-game";

const BRIDGE_PROTOCOL = "soluce-switcher-hydra";
const BRIDGE_VERSION = 1;
const MAX_REQUEST_BYTES = 8 * 1024;
const CLIENT_TIMEOUT_MS = 4_000;

interface BridgeEndpoint {
  protocol: typeof BRIDGE_PROTOCOL;
  version: typeof BRIDGE_VERSION;
  pipeName: string;
  token: string;
  serverPid: number;
  startedAtUtc: string;
}

interface BridgeRequest {
  protocol?: unknown;
  version?: unknown;
  requestId?: unknown;
  token?: unknown;
  action?: unknown;
  processId?: unknown;
}

interface BridgeResponse {
  protocol: typeof BRIDGE_PROTOCOL;
  version: typeof BRIDGE_VERSION;
  requestId: string | null;
  status:
    | "matched"
    | "not-found"
    | "invalid-request"
    | "unauthorized"
    | "unsupported";
  game?: {
    title: string;
    provider: string;
    providerGameId: string;
    executablePath: string | null;
    trackingExecutablePaths: string[];
    matchedProcessId: number;
    hydraLaunchProcessId: number | null;
    steamAppId: string | null;
    catalogueProvider: string | null;
    catalogueGameId: string | null;
  };
}

const getBridgeDirectory = () => {
  const localAppData = process.env.LOCALAPPDATA;
  const root = localAppData && path.isAbsolute(localAppData)
    ? localAppData
    : app.getPath("appData");
  return path.join(root, "SoluceSwitcher", "HydraBridge");
};

const getEndpointPath = () =>
  path.join(getBridgeDirectory(), "endpoint.json");

const constantTimeTokenEquals = (provided: unknown, expected: string) => {
  if (typeof provided !== "string") return false;
  const providedBytes = Buffer.from(provided, "utf8");
  const expectedBytes = Buffer.from(expected, "utf8");
  return providedBytes.length === expectedBytes.length &&
    timingSafeEqual(providedBytes, expectedBytes);
};

const createResponse = (
  requestId: string | null,
  status: BridgeResponse["status"],
  game?: BridgeResponse["game"]
): BridgeResponse => ({
  protocol: BRIDGE_PROTOCOL,
  version: BRIDGE_VERSION,
  requestId,
  status,
  ...(game ? { game } : {}),
});

const readRequest = (line: string): BridgeRequest | null => {
  try {
    const parsed: unknown = JSON.parse(line);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as BridgeRequest;
  } catch {
    return null;
  }
};

const handleRequest = async (
  line: string,
  expectedToken: string
): Promise<BridgeResponse> => {
  const request = readRequest(line);
  if (!request) return createResponse(null, "invalid-request");

  const requestId =
    typeof request.requestId === "string" && request.requestId.length <= 64
      ? request.requestId
      : null;

  if (
    request.protocol !== BRIDGE_PROTOCOL ||
    request.version !== BRIDGE_VERSION
  ) {
    return createResponse(requestId, "unsupported");
  }

  if (!constantTimeTokenEquals(request.token, expectedToken)) {
    return createResponse(requestId, "unauthorized");
  }

  if (
    request.action !== "resolve-process" ||
    typeof request.processId !== "number" ||
    !Number.isSafeInteger(request.processId) ||
    request.processId <= 0
  ) {
    return createResponse(requestId, "invalid-request");
  }

  try {
    const identity = await resolveHydraGameForProcess(request.processId);
    if (!identity) return createResponse(requestId, "not-found");

    return createResponse(requestId, "matched", {
      title: identity.title,
      provider: identity.shop,
      providerGameId: identity.objectId,
      executablePath: identity.executablePath,
      trackingExecutablePaths: identity.trackingExecutablePaths,
      matchedProcessId: request.processId,
      hydraLaunchProcessId: identity.processId,
      steamAppId: identity.steamAppId,
      catalogueProvider: identity.catalogueGame?.shop ?? null,
      catalogueGameId: identity.catalogueGame?.objectId ?? null,
    });
  } catch (error) {
    logger.warn("SoluceSwitcher bridge could not resolve the requested process", error);
    return createResponse(requestId, "not-found");
  }
};

class SoluceSwitcherBridgeService {
  private server: net.Server | null = null;
  private endpoint: BridgeEndpoint | null = null;
  private endpointPath: string | null = null;
  private readonly clients = new Set<net.Socket>();

  async start() {
    if (process.platform !== "win32" || this.server) return;

    const pipeName = "SoluceSwitcher-Hydra-" + randomBytes(16).toString("hex");
    const pipePath = "\\\\.\\pipe\\" + pipeName;
    const token = randomBytes(32).toString("hex");
    const endpointPath = getEndpointPath();

    const server = net.createServer((socket) => {
      this.clients.add(socket);
      socket.once("close", () => this.clients.delete(socket));
      socket.on("error", () => this.clients.delete(socket));
      socket.setEncoding("utf8");
      socket.setTimeout(CLIENT_TIMEOUT_MS, () => socket.destroy());

      let buffer = "";
      let handled = false;
      socket.on("data", (chunk: string) => {
        if (handled) return;
        buffer += chunk;
        if (Buffer.byteLength(buffer, "utf8") > MAX_REQUEST_BYTES) {
          handled = true;
          socket.end(JSON.stringify(createResponse(null, "invalid-request")) + "\n");
          return;
        }

        const newline = buffer.indexOf("\n");
        if (newline < 0) return;

        handled = true;
        const line = buffer.slice(0, newline).trim();
        void handleRequest(line, token).then((response) => {
          if (!socket.destroyed) {
            socket.end(JSON.stringify(response) + "\n");
          }
        }).catch((error) => {
          logger.warn("SoluceSwitcher bridge request failed", error);
          if (!socket.destroyed) {
            socket.end(JSON.stringify(createResponse(null, "not-found")) + "\n");
          }
        });
      });
    });

    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error) => {
        server.off("listening", onListening);
        reject(error);
      };
      const onListening = () => {
        server.off("error", onError);
        resolve();
      };
      server.once("error", onError);
      server.once("listening", onListening);
      server.listen(pipePath);
    });

    const endpoint: BridgeEndpoint = {
      protocol: BRIDGE_PROTOCOL,
      version: BRIDGE_VERSION,
      pipeName,
      token,
      serverPid: process.pid,
      startedAtUtc: new Date().toISOString(),
    };

    try {
      await fs.mkdir(path.dirname(endpointPath), { recursive: true });
      const temporaryPath = endpointPath + "." + process.pid + ".tmp";
      await fs.writeFile(
        temporaryPath,
        JSON.stringify(endpoint, null, 2) + "\n",
        { encoding: "utf8", mode: 0o600 }
      );
      await fs.rm(endpointPath, { force: true });
      await fs.rename(temporaryPath, endpointPath);
    } catch (error) {
      for (const client of this.clients) client.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      throw error;
    }

    server.on("error", (error) => {
      logger.warn("SoluceSwitcher named-pipe server reported an error", error);
    });

    this.server = server;
    this.endpoint = endpoint;
    this.endpointPath = endpointPath;
    logger.info("SoluceSwitcher local bridge started", {
      pipeName,
      endpointPath,
      protocolVersion: BRIDGE_VERSION,
    });
  }

  async stop() {
    const server = this.server;
    const endpoint = this.endpoint;
    const endpointPath = this.endpointPath;

    this.server = null;
    this.endpoint = null;
    this.endpointPath = null;

    for (const client of this.clients) client.destroy();
    this.clients.clear();

    if (server) {
      await new Promise<void>((resolve) => {
        if (!server.listening) {
          resolve();
          return;
        }
        server.close(() => resolve());
      });
    }

    if (endpoint && endpointPath) {
      try {
        const current = JSON.parse(await fs.readFile(endpointPath, "utf8")) as Partial<BridgeEndpoint>;
        if (current.token === endpoint.token && current.pipeName === endpoint.pipeName) {
          await fs.rm(endpointPath, { force: true });
        }
      } catch {
        // The endpoint may already have been replaced or removed.
      }
    }

    if (endpoint) {
      logger.info("SoluceSwitcher local bridge stopped");
    }
  }
}

export const SoluceSwitcherBridge = new SoluceSwitcherBridgeService();
