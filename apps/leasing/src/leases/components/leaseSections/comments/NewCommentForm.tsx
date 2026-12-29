import React, { useEffect } from "react";
import { Form, useForm } from "react-final-form";
import { useAppDispatch, useAppSelector } from "@/root/hooks";
import Authorization from "@/components/authorization/Authorization";
import Button from "@/components/button/Button";
import FormField from "@/components/form/final-form/FormField";
import { receiveIsSaveClicked } from "@/comments/slice";
import { FieldTypes } from "@/enums";
import { ButtonColors } from "@/components/enums";
import { CommentFieldPaths, CommentFieldTitles } from "@/comments/enums";
import { getUiDataCommentKey } from "@/uiData/helpers";
import { getFieldAttributes, isFieldAllowedToEdit } from "@/util/helpers";
import {
  getAttributes as getCommentAttributes,
  getIsSaveClicked,
} from "@/comments/selectors";
type Props = {
  onAddComment: (text: string, topic: number) => void;
  onDirtyChange: (dirty: boolean) => void;
};

const CommentFormDirtyState = ({
  onDirtyChange,
}: Pick<Props, "onDirtyChange">) => {
  const form = useForm();
  useEffect(
    () => form.subscribe(({ dirty }) => onDirtyChange(dirty), { dirty: true }),
    [form, onDirtyChange],
  );
  return null;
};

const NewCommentForm = ({ onAddComment, onDirtyChange }: Props) => {
  const dispatch = useAppDispatch();
  const commentAttributes = useAppSelector(getCommentAttributes);
  const isSaveClicked = useAppSelector(getIsSaveClicked);
  return (
    <Form
      initialValues={{ text: "", topic: "" }}
      onSubmit={({ text, topic }) => onAddComment(text, Number(topic))}
      subscription={{ valid: true }}
    >
      {({ handleSubmit, valid }) => (
        <form
          onSubmit={(event) => {
            dispatch(receiveIsSaveClicked(true));
            return handleSubmit(event);
          }}
        >
          <CommentFormDirtyState onDirtyChange={onDirtyChange} />
          <Authorization
            allow={isFieldAllowedToEdit(
              commentAttributes,
              CommentFieldPaths.TOPIC,
            )}
          >
            <FormField
              disableDirty
              disableTouched={isSaveClicked}
              fieldAttributes={getFieldAttributes(
                commentAttributes,
                CommentFieldPaths.TOPIC,
              )}
              name="topic"
              overrideValues={{
                label: CommentFieldTitles.TOPIC,
              }}
              enableUiDataEdit
              uiDataKey={getUiDataCommentKey(CommentFieldPaths.TOPIC)}
            />
          </Authorization>
          <Authorization
            allow={isFieldAllowedToEdit(
              commentAttributes,
              CommentFieldPaths.TEXT,
            )}
          >
            <FormField
              disableDirty
              disableTouched={isSaveClicked}
              fieldAttributes={getFieldAttributes(
                commentAttributes,
                CommentFieldPaths.TEXT,
              )}
              name="text"
              overrideValues={{
                label: CommentFieldTitles.TEXT,
                fieldType: FieldTypes.TEXTAREA,
              }}
              enableUiDataEdit
              uiDataKey={getUiDataCommentKey(CommentFieldPaths.TEXT)}
            />
          </Authorization>
          <Button
            className={`${ButtonColors.SUCCESS} no-margin`}
            disabled={isSaveClicked && !valid}
            type="submit"
            text="Kommentoi"
          />
        </form>
      )}
    </Form>
  );
};

export default NewCommentForm;
