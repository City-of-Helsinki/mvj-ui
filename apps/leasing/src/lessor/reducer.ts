import { combineReducers } from "redux";
import { handleActions } from "redux-actions";
import type { Reducer } from "types";
import type { LessorList, ReceiveLessorsAction } from "@/lessor/types";
const listReducer: Reducer<LessorList> = handleActions(
  {
    ["mvj/lessors/RECEIVE_ALL"]: (
      state: LessorList,
      { payload }: ReceiveLessorsAction,
    ) => {
      return payload;
    },
  },
  [],
);
export default combineReducers({
  list: listReducer,
});
