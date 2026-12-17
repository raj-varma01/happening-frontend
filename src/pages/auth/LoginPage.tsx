import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { store } from "../../app/store";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { ROUTE_PATHS } from "../../constants/route.constants";
import { loginSchema, type LoginFormValues } from "../../features/auth/auth.schemas";
import { clearAuthErrors, loginUser } from "../../features/auth/authSlice";
import type { LoginRequest } from "../../features/auth/auth.types";
import { getPostAuthNavigationState } from "../../utils/navigation.utils";

export function LoginPage() {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const loginStatus = useAppSelector((state) => state.auth.loginStatus);
  const loginError = useAppSelector((state) => state.auth.loginError);
  const isLoggingIn = loginStatus === "pending";
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    dispatch(clearAuthErrors());
  }, [dispatch]);

  const clearServerError = (): void => {
    if (loginError !== null) {
      dispatch(clearAuthErrors());
    }
  };

  const onSubmit = async (values: LoginFormValues): Promise<void> => {
    if (isLoggingIn) {
      return;
    }

    const request: LoginRequest = values;
    try {
      const result = await dispatch(loginUser(request));
      if (
        loginUser.fulfilled.match(result) &&
        store.getState().auth.acceptedAuthRequestId === result.meta.requestId &&
        store.getState().auth.acceptedAuthOperation === "login"
      ) {
        toast.success("Login successful");
      }
    } catch {
      // Dispatch resolves with rejected actions; this guards unexpected failures.
    }
  };

  return (
    <section className="rounded-md border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-2">
        <h1 className="text-2xl font-semibold text-slate-900">Login</h1>
        <p className="text-sm text-slate-600">Sign in to your account to continue.</p>
      </div>

      <form className="space-y-5" noValidate onSubmit={handleSubmit(onSubmit)}>
        <Input
          {...register("email", { onChange: clearServerError })}
          label="Email"
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
          error={errors.email?.message}
          disabled={isLoggingIn}
        />

        <Input
          {...register("password", { onChange: clearServerError })}
          label="Password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password?.message}
          disabled={isLoggingIn}
        />

        {loginError && (
          <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {loginError.message}
          </div>
        )}

        <Button type="submit" className="w-full" isLoading={isLoggingIn} loadingText="Logging in...">
          Login
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link
          to={ROUTE_PATHS.AUTH.REGISTER}
          state={getPostAuthNavigationState(location.state)}
          className="text-blue-600 underline-offset-2 hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
        >
          Don&apos;t have an account? Register
        </Link>
      </p>
    </section>
  );
}
