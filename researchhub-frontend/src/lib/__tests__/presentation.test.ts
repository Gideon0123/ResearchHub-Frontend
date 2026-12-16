import { describe, expect, it } from "vitest";
import { getCollaborationState, getPersonDisplayName, isOwnMessage } from "../presentation";

describe("conversation message alignment", () => {
  it("identifies the logged-in user's message as an outgoing message", () => {
    expect(isOwnMessage(7, 7)).toBe(true);
    expect(isOwnMessage("7", 7)).toBe(true);
  });

  it("identifies another participant's message as an incoming message", () => {
    expect(isOwnMessage(5, 7)).toBe(false);
  });

  it("does not treat missing user IDs as an outgoing message", () => {
    expect(isOwnMessage(undefined, 7)).toBe(false);
  });
});

describe("collaboration directory actions", () => {
  const connected = new Set([11, 12]);
  const pending = new Set([13]);

  it("disables connect for the current user", () => {
    expect(getCollaborationState(7, 7, connected, pending)).toBe("SELF");
  });

  it("disables connect for an existing connection", () => {
    expect(getCollaborationState(11, 7, connected, pending)).toBe("CONNECTED");
  });

  it("disables connect when a request is pending", () => {
    expect(getCollaborationState(13, 7, connected, pending)).toBe("PENDING");
  });

  it("allows a new connection request", () => {
    expect(getCollaborationState(14, 7, connected, pending)).toBe("AVAILABLE");
  });
});

describe("researcher display names", () => {
  it("prefers the researcher's full name", () => {
    expect(getPersonDisplayName({ firstName: "Jouler", lastName: "Vanessa", id: 9 })).toBe(
      "Jouler Vanessa",
    );
  });

  it("uses a useful fallback when a full name is unavailable", () => {
    expect(getPersonDisplayName({ username: "jvanessa" })).toBe("jvanessa");
  });
});
