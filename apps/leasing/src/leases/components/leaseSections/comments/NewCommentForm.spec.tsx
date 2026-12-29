import React from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { Field } from "react-final-form";
import { afterEach, expect, it, vi } from "vitest";
import NewCommentForm from "./NewCommentForm";
import { receiveIsSaveClicked } from "@/comments/slice";

const dispatch = vi.fn();
vi.mock("@/root/hooks", () => ({
  useAppDispatch: () => dispatch,
  useAppSelector: (selector) =>
    selector({
      comment: { attributes: {}, isSaveClicked: false },
    }),
}));
vi.mock("@/components/authorization/Authorization", () => ({
  default: ({ children }) => children,
}));
vi.mock("@/util/helpers", () => ({
  getFieldAttributes: () => ({}),
  isFieldAllowedToEdit: () => true,
}));
vi.mock("@/components/form/final-form/FormField", () => ({
  default: ({ name }) => (
    <Field name={name} validate={(value) => (value ? undefined : "Required")}>
      {({ input, meta }) => (
        <>
          <input {...input} aria-label={name} />
          {meta.touched && meta.error && <span>{meta.error}</span>}
        </>
      )}
    </Field>
  ),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("validates the draft without submitting invalid values", () => {
  const onAddComment = vi.fn();
  const { getByRole, getAllByText } = render(
    <NewCommentForm onAddComment={onAddComment} onDirtyChange={vi.fn()} />,
  );
  fireEvent.click(getByRole("button", { name: "Kommentoi" }));
  expect(onAddComment).not.toHaveBeenCalled();
  expect(dispatch).toHaveBeenCalledWith(receiveIsSaveClicked(true));
  expect(getAllByText("Required")).toHaveLength(2);
});

it("submits the comment and topic and reports draft changes", () => {
  const onAddComment = vi.fn();
  const onDirtyChange = vi.fn();
  const { getByLabelText, getByRole } = render(
    <NewCommentForm
      onAddComment={onAddComment}
      onDirtyChange={onDirtyChange}
    />,
  );
  expect(onDirtyChange).toHaveBeenCalledWith(false);
  fireEvent.change(getByLabelText("text"), {
    target: { value: "Comment text" },
  });
  fireEvent.change(getByLabelText("topic"), { target: { value: "7" } });
  expect(onDirtyChange).toHaveBeenCalledWith(true);
  fireEvent.click(getByRole("button", { name: "Kommentoi" }));
  expect(onAddComment).toHaveBeenCalledExactlyOnceWith("Comment text", 7);
  expect((getByLabelText("text") as HTMLInputElement).value).toBe(
    "Comment text",
  );
});
