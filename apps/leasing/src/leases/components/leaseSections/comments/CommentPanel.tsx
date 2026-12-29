import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import classNames from "classnames";
import { isEmpty } from "lodash-es";
import { useAppDispatch, useAppSelector } from "@/root/hooks";
import { ActionTypes, ModalConsumer } from "@/app/ModalContext";
import Authorization from "@/components/authorization/Authorization";
import CheckboxInput from "@/components/inputs/CheckboxInput";
import CloseButton from "@/components/button/CloseButton";
import Comment from "./Comment";
import FormText from "@/components/form/FormText";
import NewCommentForm from "./NewCommentForm";
import {
  clearEditFlags,
  createComment,
  receiveIsSaveClicked,
} from "@/comments/slice";
import { ConfirmationModalTexts, Methods } from "@/enums";
import { ButtonColors } from "@/components/enums";
import { CommentFieldPaths } from "@/comments/enums";
import {
  getFieldOptions,
  isFieldAllowedToEdit,
  isMethodAllowed,
  sortStringByKeyDesc,
} from "@/util/helpers";
import { getContentComments } from "@/comments/helpers";
import {
  getAttributes as getCommentAttributes,
  getCommentsByLease,
  getEditModeFlags,
  getMethods as getCommentMethods,
} from "@/comments/selectors";
import { getCurrentLease } from "@/leases/selectors";
import { getUserActiveServiceUnit } from "@/usersPermissions/selectors";
type Props = {
  isOpen: boolean;
  onClose: (...args: Array<any>) => any;
};
const getCommentsByTopic = (
  comments: Array<Record<string, any>>,
  topic: Record<string, any>,
): Array<Record<string, any>> => {
  if (!comments || !comments.length) {
    return [];
  }

  return comments.filter((comment) => comment.topic === topic.value);
};

const CommentPanel = ({ isOpen, onClose }: Props) => {
  const dispatch = useAppDispatch();
  const currentLease = useAppSelector(getCurrentLease);
  const commentAttributes = useAppSelector(getCommentAttributes);
  const commentList = useAppSelector((state) =>
    getCommentsByLease(state, currentLease.id),
  );
  const commentMethods = useAppSelector(getCommentMethods);
  const editModeFlags = useAppSelector(getEditModeFlags);
  const resetVersion = useAppSelector(
    (state) => state.comment.newCommentFormResetVersion,
  );
  const [isNewCommentFormDirty, setIsNewCommentFormDirty] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const userActiveServiceUnit = useAppSelector(getUserActiveServiceUnit);
  const previousIsOpen = useRef(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [selectedTopics, setSelectedTopics] = useState<Array<string>>([]);
  const comments = getContentComments(commentList);
  const topicOptions = getFieldOptions(
    commentAttributes,
    CommentFieldPaths.TOPIC,
    false,
  );
  const allowEdit =
    isFieldAllowedToEdit(commentAttributes, CommentFieldPaths.TOPIC) &&
    isMethodAllowed(commentMethods, Methods.PATCH);

  useEffect(() => {
    dispatch(receiveIsSaveClicked(false));
    return () => {
      dispatch(clearEditFlags());
    };
  }, [dispatch]);

  useLayoutEffect(() => {
    if (!previousIsOpen.current && isOpen) {
      setFormVersion((version) => version + 1);
      setIsNewCommentFormDirty(false);
      dispatch(receiveIsSaveClicked(false));
      setIsOpening(true);
    } else if (previousIsOpen.current && !isOpen) {
      setIsClosing(true);
    }
    previousIsOpen.current = isOpen;
  }, [dispatch, isOpen]);

  const transitionEnds = () => {
    if (isClosing) {
      dispatch(clearEditFlags());
    }
    setIsClosing(false);
    setIsOpening(false);
  };
  const getFilteredComments = () => {
    const sortedComments = [...comments].sort((a, b) =>
      sortStringByKeyDesc(a, b, "modified_at"),
    );
    return selectedTopics.length
      ? sortedComments.filter(
          (comment) => selectedTopics.indexOf(comment.topic) !== -1,
        )
      : sortedComments;
  };
  const handleCreateComment = (text: string, topic: number) => {
    dispatch(
      createComment({
        lease: currentLease.id,
        text: text,
        topic: topic,
      }),
    );
  };
  const filteredComments = getFilteredComments();

  const isServiceUnitSameAsActiveServiceUnit = () => {
    return userActiveServiceUnit?.id === currentLease?.service_unit?.id;
  };

  return (
    <div
      onTransitionEnd={transitionEnds}
      className={classNames("comment-panel", {
        "is-panel-open": isOpen,
      })}
    >
      <div hidden={!isOpen && !isClosing && !isOpening}>
        <div className="comment-panel__wrapper">
          <div className="comment-panel__title">
            <h1>Kommentit</h1>
            <ModalConsumer>
              {({ modalDispatch }) => {
                const isAnyCommentEditOpen = () => {
                  if (isEmpty(editModeFlags)) return false;

                  for (const key of Object.keys(editModeFlags)) {
                    if (editModeFlags[key]) return true;
                  }

                  return false;
                };

                const handleClose = () => {
                  if (isNewCommentFormDirty || isAnyCommentEditOpen()) {
                    modalDispatch({
                      type: ActionTypes.SHOW_CONFIRMATION_MODAL,
                      confirmationFunction: () => {
                        onClose();
                        dispatch(receiveIsSaveClicked(false));
                      },
                      confirmationModalButtonClassName: ButtonColors.ALERT,
                      confirmationModalButtonText:
                        ConfirmationModalTexts.CLOSE_COMMENT_PANEL.BUTTON,
                      confirmationModalLabel:
                        ConfirmationModalTexts.CLOSE_COMMENT_PANEL.LABEL,
                      confirmationModalTitle:
                        ConfirmationModalTexts.CLOSE_COMMENT_PANEL.TITLE,
                    });
                  } else {
                    onClose();
                    dispatch(receiveIsSaveClicked(false));
                  }
                };

                return (
                  <CloseButton
                    className="position-topright"
                    onClick={handleClose}
                    title="Sulje"
                  />
                );
              }}
            </ModalConsumer>
          </div>

          <Authorization
            allow={
              isMethodAllowed(commentMethods, Methods.POST) &&
              isServiceUnitSameAsActiveServiceUnit()
            }
          >
            <NewCommentForm
              key={`${currentLease.id}-${formVersion}-${resetVersion}`}
              onAddComment={handleCreateComment}
              onDirtyChange={setIsNewCommentFormDirty}
            />
          </Authorization>

          {comments &&
            !!comments.length &&
            topicOptions &&
            !!topicOptions.length && (
              <div className="comment-panel__filters">
                <span className="comment-panel__filters-title">Suodatus</span>

                <CheckboxInput
                  checkboxName="checkbox-buttons-document-type"
                  legend="Suodata kommentteja"
                  onChange={setSelectedTopics}
                  options={topicOptions}
                  value={selectedTopics}
                />
              </div>
            )}

          {!filteredComments ||
            (!filteredComments.length && (
              <div className="comment-panel__comments">
                <FormText>Ei kommentteja</FormText>
              </div>
            ))}
          {filteredComments && !!filteredComments.length && (
            <div className="comment-panel__comments">
              {topicOptions &&
                !!topicOptions.length &&
                topicOptions.map((topic) => {
                  const comments = getCommentsByTopic(filteredComments, topic);
                  if (!comments.length) return null;
                  return (
                    <div
                      className="comment-panel__comments-section"
                      key={topic.value}
                    >
                      <h3>{topic.label}</h3>
                      {comments.map((comment) => (
                        <Comment
                          key={comment.id}
                          allowEdit={allowEdit}
                          comment={comment}
                          user={comment.user}
                        />
                      ))}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommentPanel;
