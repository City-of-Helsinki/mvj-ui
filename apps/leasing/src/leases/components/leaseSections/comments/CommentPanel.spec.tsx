import React from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CommentPanel from "./CommentPanel";
import { clearEditFlags, receiveIsSaveClicked } from "@/comments/slice";

const dispatch = vi.fn();
const { modalDispatch } = vi.hoisted(() => ({ modalDispatch: vi.fn() }));
const state = {
  lease: { current: { id: 1 } },
  comment: {
    attributes: {},
    byLease: {},
    methods: { POST: true },
    isEditModeById: {},
    newCommentFormResetVersion: 0,
  },
  usersPermissions: { activeServiceUnit: {} },
};
vi.mock("@/root/hooks", () => ({
  useAppDispatch: () => dispatch,
  useAppSelector: (selector) => selector(state),
}));

vi.mock("@/app/ModalContext", () => ({
  ActionTypes: { SHOW_CONFIRMATION_MODAL: "confirm" },
  ModalConsumer: ({ children }) => children({ modalDispatch }),
}));
vi.mock("@/components/authorization/Authorization", () => ({
  default: ({ children }) => children,
}));
vi.mock("./NewCommentForm", () => ({
  default: function MockNewCommentForm({ onDirtyChange }) {
    const [text, setText] = React.useState("");
    return (
      <input
        aria-label="Comment draft"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onDirtyChange(Boolean(event.target.value));
        }}
      />
    );
  },
}));
vi.mock("./Comment", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  state.comment.newCommentFormResetVersion = 0;
});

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
    expect(
      dispatch.mock.calls.filter(
        ([action]) => action.type === receiveIsSaveClicked.type,
      ),
    ).toHaveLength(2);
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

  it("clears drafts on reopening and after successful creation", () => {
    const props = { isOpen: true, onClose: vi.fn() };
    const { getByLabelText, rerender } = render(<CommentPanel {...props} />);
    fireEvent.change(getByLabelText("Comment draft"), {
      target: { value: "Draft" },
    });
    rerender(<CommentPanel {...props} isOpen={false} />);
    rerender(<CommentPanel {...props} />);
    expect((getByLabelText("Comment draft") as HTMLInputElement).value).toBe(
      "",
    );
    fireEvent.change(getByLabelText("Comment draft"), {
      target: { value: "New draft" },
    });
    state.comment.newCommentFormResetVersion += 1;
    rerender(<CommentPanel {...props} />);
    expect((getByLabelText("Comment draft") as HTMLInputElement).value).toBe(
      "",
    );
  });

  it("asks before closing with an unsaved draft", () => {
    const onClose = vi.fn();
    const { getByLabelText, getByTitle } = render(
      <CommentPanel isOpen onClose={onClose} />,
    );
    fireEvent.change(getByLabelText("Comment draft"), {
      target: { value: "Draft" },
    });
    fireEvent.click(getByTitle("Sulje"));
    expect(onClose).not.toHaveBeenCalled();
    expect(modalDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "confirm",
        confirmationFunction: expect.any(Function),
      }),
    );
    modalDispatch.mock.lastCall[0].confirmationFunction();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
