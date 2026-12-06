
import { create } from "zustand";
import {
  type FocusLayer,
  NavigationService,
  type FocusNode,
  type FocusRegion,
  type NavigationDebugSnapshot,
} from "../services";

interface NavigationStoreSnapshot {
  currentFocusId: string | null;
  nodes: FocusNode[];
  regions: FocusRegion[];
  layers: FocusLayer[];
  debugSnapshot: NavigationDebugSnapshot;
}

interface NavigationStoreState extends NavigationStoreSnapshot {
  syncFromService: (navigation?: NavigationService) => void;
  syncFromSnapshot: (snapshot: NavigationStoreSnapshot) => void;
}

const navigation = NavigationService.getInstance();

interface CachedNavigationStructure {
  version: number;
  nodes: FocusNode[];
  regions: FocusRegion[];
  layers: FocusLayer[];
}

const structureSnapshots = new WeakMap<
  NavigationService,
  CachedNavigationStructure
>();

const getSnapshotFromService = (
  source: NavigationService = navigation
): NavigationStoreSnapshot => {
  const version = source.getStructureVersion();
  let structure = structureSnapshots.get(source);

  if (!structure || structure.version !== version) {
    structure = {
      version,
      nodes: source.getNodes(),
      regions: source.getRegions(),
      layers: source.getLayers(),
    };
    structureSnapshots.set(source, structure);
  }

  return {
    currentFocusId: source.getCurrentFocusId(),
    nodes: structure.nodes,
    regions: structure.regions,
    layers: structure.layers,
    debugSnapshot: source.getDebugSnapshot(),
  };
};

export const useNavigationStore = create<NavigationStoreState>((set) => ({
  ...getSnapshotFromService(),

  syncFromService: (source = navigation) => {
    set(getSnapshotFromService(source));
  },

  syncFromSnapshot: (snapshot) => {
    set(snapshot);
  },
}));

export function useNavigationIsFocused(id: string) {
  return useNavigationStore((state) => state.currentFocusId === id);
}

export function useNavigationDebugState() {
  const currentFocusId = useNavigationStore((state) => state.currentFocusId);
  const nodes = useNavigationStore((state) => state.nodes);
  const regions = useNavigationStore((state) => state.regions);
  const layers = useNavigationStore((state) => state.layers);
  const debugSnapshot = useNavigationStore((state) => state.debugSnapshot);

  return {
    currentFocusId,
    nodes,
    regions,
    layers,
    debugSnapshot,
  };
}

export function useNavigationSnapshot() {
  return useNavigationDebugState();
}
