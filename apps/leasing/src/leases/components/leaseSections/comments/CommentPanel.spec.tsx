import React from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CommentPanel from "./CommentPanel";
import { FormNames } from "@/enums";
import { clearEditFlags, receiveIsSaveClicked } from "@/comments/slice";

const dispatch = vi.fn();
const state = {
  lease: { current: { id: 1 } },
  comment: { attributes: {}, byLease: {}, methods: {}, isEditModeById: {} },
  usersPermissions: { activeServiceUnit: {} },
  form: {},
};
vi.mock("@/root/hooks", () => ({
  useAppDispatch: () => dispatch,
  useAppSelector: (selector) => selector(state),
}));

vi.mock("@/app/ModalContext", () => ({
  ActionTypes: { SHOW_CONFIRMATION_MODAL: "confirm" },
  ModalConsumer: ({ children }) => children({ modalDispatch: vi.fn() }),
}));
vi.mock("./NewCommentForm", () => ({ default: () => null }));
vi.mock("./Comment", () => ({ default: () => null }));

afterEach(cleanup);

describe("CommentPanel", () => {
  it("initializes on opening and clears edit flags after closing", () => {
    const props = { isOpen: false, onClose: vi.fn() };
    const { container, rerender, unmount } = render(
      <CommentPanel {...props} />,
    );
    const panel = container.querySelector(".comment-panel") as HTMLElement;
    const content = panel.firstElementChild as HTMLElement;
    expect(content.hidden).toBe(true);
    expect(dispatch).toHaveBeenCalledWith(receiveIsSaveClicked(false));

    rerender(<CommentPanel {...props} isOpen />);
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "@@redux-form/INITIALIZE",
        meta: expect.objectContaining({ form: FormNames.LEASE_NEW_COMMENT }),
        payload: { text: "", topic: "" },
      }),
    );
    expect(content.hidden).toBe(false);
    fireEvent.transitionEnd(panel);

    rerender(<CommentPanel {...props} />);
    expect(content.hidden).toBe(false);
    fireEvent.transitionEnd(panel);
    expect(content.hidden).toBe(true);
    expect(
      dispatch.mock.calls.filter(
        ([action]) => action.type === clearEditFlags.type,
      ),
    ).toHaveLength(1);
    unmount();
    expect(
      dispatch.mock.calls.filter(
        ([action]) => action.type === clearEditFlags.type,
      ),
    ).toHaveLength(2);
  });
});
