import type { RootState } from "@/root/types";
import rootReducer from "@/root/rootReducer";
export const getTestRootState = (
  overrides: Partial<RootState> = {},
): RootState => {
  return { ...rootReducer(undefined, { type: "@@INIT" }), ...overrides };
};
