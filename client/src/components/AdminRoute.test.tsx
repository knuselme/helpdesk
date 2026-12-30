import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { Role } from "core/constants/role.ts";
import { useSession } from "@/lib/auth-client";
import AdminRoute from "./AdminRoute";

vi.mock("@/lib/auth-client", () => ({ useSession: vi.fn() }));

function mockSession(session: { data: unknown; isPending: boolean }) {
  vi.mocked(useSession).mockReturnValue(
    session as ReturnType<typeof useSession>
  );
}

function renderUsersRoute() {
  render(
    <MemoryRouter initialEntries={["/users"]}>
      <Routes>
        <Route path="/" element={<p>Home page</p>} />
        <Route element={<AdminRoute />}>
          <Route path="/users" element={<p>Users page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("AdminRoute", () => {
  it("should render the page for admins", () => {
    mockSession({ data: { user: { role: Role.admin } }, isPending: false });
    renderUsersRoute();

    expect(screen.getByText("Users page")).toBeInTheDocument();
  });

  it.each([
    ["agents", { user: { role: Role.agent } }],
    ["signed-out visitors", null],
  ])("should redirect %s to the home page", (_who, data) => {
    mockSession({ data, isPending: false });
    renderUsersRoute();

    expect(screen.getByText("Home page")).toBeInTheDocument();
    expect(screen.queryByText("Users page")).not.toBeInTheDocument();
  });

  it("should neither show the page nor redirect while the session is loading", () => {
    mockSession({ data: null, isPending: true });
    renderUsersRoute();

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByText("Users page")).not.toBeInTheDocument();
    expect(screen.queryByText("Home page")).not.toBeInTheDocument();
  });
});
