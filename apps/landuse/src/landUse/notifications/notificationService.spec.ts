import { afterEach, expect, it } from "vitest";
import {
  dismissNotification,
  getNotificationQueue,
  showLanduseApiErrorNotification,
  showLanduseInfoNotification,
  showLanduseSuccessNotification,
} from "./notificationService";

afterEach(() => {
  getNotificationQueue().forEach(({ id }) => dismissNotification(id));
});

it("only auto-closes success and info notifications", () => {
  showLanduseApiErrorNotification(new Error("Request failed"));
  showLanduseSuccessNotification("Saved");
  showLanduseInfoNotification("Updated");

  expect(getNotificationQueue()).toMatchObject([
    { type: "error", autoCloseDuration: 0 },
    { type: "success", autoCloseDuration: 4_000 },
    { type: "info", autoCloseDuration: 4_000 },
  ]);
});
