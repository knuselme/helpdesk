import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useQueryClient } from "@tanstack/react-query";
import { renderWithQuery } from "@/test/render";
import UserMenu from "./UserMenu";

const { signOut, useSession, navigate } = vi.hoisted(() => ({
  signOut: vi.fn(),
  useSession: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/lib/auth-client", () => ({ signOut, useSession }));

vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  useNavigate: () => navigate,
}));

let queryClient: ReturnType<typeof useQueryClient>;

function CaptureQueryClient() {
  const client = useQueryClient();
  return <button onClick={() => (queryClient = client)}>capture</button>;
}

async function renderMenu() {
  renderWithQuery(
    <>
      <UserMenu />
      <CaptureQueryClient />
    </>
  );
  await userEvent.click(screen.getByText("capture"));
  queryClient.setQueryData(["tickets"], ["cached"]);
}

const clickSignOut = () =>
  userEvent.click(screen.getByRole("button", { name: "Sign out" }));

beforeEach(() => {
  vi.resetAllMocks();
  useSession.mockReturnValue({ data: { user: { name: "Jane Doe" } } });
  signOut.mockResolvedValue({ data: { success: true }, error: null });
});

describe("UserMenu", () => {
  it("shows the user's name", async () => {
    await renderMenu();
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
  });

  it("signs out, clears cached data and redirects to login", async () => {
    await renderMenu();
    await clickSignOut();

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/login", { replace: true })
    );
    expect(signOut).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(["tickets"])).toBeUndefined();
  });

  it("shows an error and stays signed in when sign out fails", async () => {
    signOut.mockResolvedValue({ data: null, error: { message: "Oops" } });
    await renderMenu();
    await clickSignOut();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to sign out"
    );
    expect(navigate).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(["tickets"])).toEqual(["cached"]);
  });
});
