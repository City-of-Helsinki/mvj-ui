import React, { PureComponent } from "react";
import { saveAs } from "file-saver";
import classNames from "classnames";
import Loader from "@/components/loader/Loader";
import LoaderWrapper from "@/components/loader/LoaderWrapper";
import { displayUIMessage, getFileNameFromResponse } from "@/util/helpers";
import { fetchWithApiToken } from "@/api/fetchWithApiToken";

// @ts-ignore
const pdfPolicy = window.trustedTypes?.createPolicy("pdf-policy", {
  createHTML: (string: string) => string,
});

type Props = {
  className?: string;
  fileName?: string;
  fileUrl: string;
  label: string;
  openInlineInNewTab?: boolean;
};
type State = {
  isLoading: boolean;
};

class FileDownloadLink extends PureComponent<Props, State> {
  state = {
    isLoading: false,
  };
  handleClick = () => {
    const {
      fileName: fileNameProp,
      fileUrl,
      label,
      openInlineInNewTab,
    } = this.props;
    const { isLoading } = this.state;
    if (isLoading) return;
    this.setState({
      isLoading: true,
    });

    const stopLoader = () => {
      this.setState({
        isLoading: false,
      });
    };

    const fetchFile = async () => {
      const request = new Request(fileUrl);

      try {
        const response = await fetchWithApiToken(request);

        switch (response.status) {
          case 200: {
            const blob = await response.blob();

            if (!openInlineInNewTab) {
              // Download the file
              const filename = fileNameProp
                ? fileNameProp
                : getFileNameFromResponse(response);
              saveAs(blob, filename || label);

              break;
            }

            // Show the file in a new tab inside a html embed element
            const contentTypeHeader = response.headers.get("Content-Type");
            const contentType = contentTypeHeader
              ? contentTypeHeader.split(";")[0]
              : "application/pdf";
            const fileBlob = new Blob([blob], { type: contentType });
            const fileUrl = URL.createObjectURL(fileBlob);
            const title = fileNameProp ? fileNameProp : label;
            const htmlContent = `<html><head><meta charset="UTF-8" /><title>${title}</title></head><body style="margin:0;"><embed src="${fileUrl}" type="${contentType}" width="100%" height="100%"></body></html>`;

            let htmlString: string | any = htmlContent;
            if (pdfPolicy) {
              htmlString = pdfPolicy.createHTML(htmlContent);
            }

            const htmlBlob = new Blob([htmlString], { type: "text/html" });
            const htmlUrl = URL.createObjectURL(htmlBlob);

            window.open(htmlUrl, "_blank");
            break;
          }

          default: {
            const errors = await response.json();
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
            break;
          }
        }

        stopLoader();
      } catch (e) {
        console.error(`Failed to download file with error ${e}`);
        stopLoader();
        displayUIMessage(
          {
            title: "",
            body: "Tiedoston lataaminen epäonnistui",
          },
          {
            type: "error",
          },
        );
      }
    };

    fetchFile();
  };
  handleKeyDown = (e: any) => {
    if (e.keyCode === 13) {
      e.preventDefault();
      this.handleClick();
    }
  };

  render() {
    const { className, label } = this.props;
    const { isLoading } = this.state;
    return (
      <a
        className={classNames("file__file-download-link", className)}
        onClick={this.handleClick}
        onKeyDown={this.handleKeyDown}
        tabIndex={0}
      >
        {label}
        {isLoading && (
          <LoaderWrapper className="small-inline-wrapper">
            <Loader isLoading={isLoading} className="small" />
          </LoaderWrapper>
        )}
      </a>
    );
  }
}

export default FileDownloadLink;
