import React from "react";
import { debounce } from "lodash-es";
import { saveAs } from "file-saver";
import Button from "@/components/button/Button";
import { ButtonColors } from "@/components/enums";
import { displayUIMessage, getFileNameFromResponse } from "@/util/helpers";
import { fetchWithApiToken } from "@/api/fetchWithApiToken";
type Props = {
  disabled: boolean;
  label: string;
  payload?: Record<string, any>;
  url: string;
  onSuccess?: () => void;
  onFailure?: () => void;
};

const FileDownloadButton = ({
  disabled,
  label,
  payload,
  url,
  onFailure,
  onSuccess,
}: Props) => {
  const fetchFile = async () => {
    try {
      let request;

      if (payload) {
        const body = JSON.stringify(payload);
        request = new Request(url, {
          method: "POST",
          body,
        });
        request.headers.set("Content-Type", "application/json");
      } else {
        request = new Request(url);
      }

      const response = await fetchWithApiToken(request);

      switch (response.status) {
        case 200: {
          const blob = await response.blob();
          const filename = getFileNameFromResponse(response);
          saveAs(blob, filename);
          onSuccess && onSuccess();
          break;
        }

        default: {
          const errors = await response.json();

          if (errors && errors.detail) {
            displayUIMessage(
              {
                title: "",
                body: errors.detail,
              },
              {
                type: "error",
              },
            );
          } else {
            const errorMessage = errors?.error ? errors.error : "";
            displayUIMessage(
              {
                title: "Tiedoston lataaminen epäonnistui",
                body: errorMessage,
              },
              {
                type: "error",
                timeOut: 10000,
              },
            );
          }

          onFailure && onFailure();
          break;
        }
      }
    } catch (e) {
      console.error(`Failed to download file with error ${e}`);
      displayUIMessage(
        {
          title: "",
          body: "Tiedoston lataaminen epäonnistui",
        },
        {
          type: "error",
        },
      );
      onFailure && onFailure();
    }
  };

  const handleClick = debounce(fetchFile, 1000, {
    leading: true,
  });
  return (
    <Button
      className={`${ButtonColors.SUCCESS} no-margin`}
      disabled={disabled}
      onClick={handleClick}
      text={label}
    />
  );
};

export default FileDownloadButton;
