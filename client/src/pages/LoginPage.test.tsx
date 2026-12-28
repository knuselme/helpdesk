import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQuery } from "@/test/render";
import LoginPage from "./LoginPage";

const { signInEmail, useSession, navigate, redirect } = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  useSession: vi.fn(),
  navigate: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth-client", () => ({
  signIn: { email: signInEmail },
  useSession,
}));

vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router")>()),
  useNavigate: () => navigate,
  Navigate: ({ to, replace }: { to: string; replace?: boolean }) => {
    redirect(to, replace);
    return null;
  },
}));

async function submit(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText("Email"), email);
  if (password) await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

beforeEach(() => {
  vi.resetAllMocks();
  useSession.mockReturnValue({ data: null, isPending: false });
  signInEmail.mockResolvedValue({ data: {}, error: null });
});

describe("LoginPage", () => {
  it("shows validation errors without calling the server", async () => {
    renderWithQuery(<LoginPage />);
    await submit("not-an-email", "");

    expect(
      await screen.findByText("Please enter a valid email")
    ).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInvalid();
    expect(signInEmail).not.toHaveBeenCalled();
  });

  it("submits the credentials and redirects home", async () => {
    renderWithQuery(<LoginPage />);
    await submit("admin@example.com", " password123 ");

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/", { replace: true })
    );
    expect(signInEmail).toHaveBeenCalledWith({
      email: "admin@example.com",
      password: " password123 ",
    });
  });

  it("shows the server error and stays on the page", async () => {
    signInEmail.mockResolvedValue({
      data: null,
      error: { message: "Invalid email or password" },
    });
    renderWithQuery(<LoginPage />);
    await submit("admin@example.com", "wrong");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password"
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it("disables the button while signing in", async () => {
    signInEmail.mockReturnValue(new Promise(() => {}));
    renderWithQuery(<LoginPage />);
    await submit("admin@example.com", "password123");

    expect(
      await screen.findByRole("button", { name: "Signing in..." })
    ).toBeDisabled();
  });

  it("shows a loading state while the session is being checked", () => {
    useSession.mockReturnValue({ data: null, isPending: true });
    renderWithQuery(<LoginPage />);

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });

  it("redirects home when already signed in", () => {
    useSession.mockReturnValue({
      data: { user: { name: "Admin" } },
      isPending: false,
    });
    renderWithQuery(<LoginPage />);

    expect(redirect).toHaveBeenCalledWith("/", true);
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });
});
