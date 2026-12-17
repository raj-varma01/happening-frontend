import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { store } from "../../app/store";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select, type SelectOption } from "../../components/ui/Select";
import { ROUTE_PATHS } from "../../constants/route.constants";
import {
  registerSchema,
  type RegisterFormInput,
  type RegisterFormValues,
} from "../../features/auth/auth.schemas";
import { clearAuthErrors, registerUser } from "../../features/auth/authSlice";
import type { RegisterRequest } from "../../features/auth/auth.types";
import { getPostAuthNavigationState } from "../../utils/navigation.utils";

const roleOptions: SelectOption[] = [
  { value: "ORGANIZER", label: "Organizer" },
  { value: "ATTENDEE", label: "Attendee" },
];

export function RegisterPage() {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const registerStatus = useAppSelector((state) => state.auth.registerStatus);
  const registerError = useAppSelector((state) => state.auth.registerError);
  const isRegistering = registerStatus === "pending";
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormInput, unknown, RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "",
    },
  });

  useEffect(() => {
    dispatch(clearAuthErrors());
  }, [dispatch]);

  const clearServerError = (): void => {
    if (registerError !== null) {
      dispatch(clearAuthErrors());
    }
  };

  const onSubmit = async (values: RegisterFormValues): Promise<void> => {
    if (isRegistering) {
      return;
    }

    const request: RegisterRequest = {
      name: values.name,
      email: values.email,
      password: values.password,
      role: values.role,
    };
    try {
      const result = await dispatch(registerUser(request));
      if (
        registerUser.fulfilled.match(result) &&
        store.getState().auth.acceptedAuthRequestId === result.meta.requestId &&
        store.getState().auth.acceptedAuthOperation === "register"
      ) {
        toast.success("Account created successfully");
      }
    } catch {
      // Dispatch resolves with rejected actions; this guards unexpected failures.
    }
  };

  return (
    <section className="rounded-md border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-2">
        <h1 className="text-2xl font-semibold text-slate-900">Create Account</h1>
        <p className="text-sm text-slate-600">Register to organize or attend events.</p>
      </div>

      <form className="space-y-5" noValidate onSubmit={handleSubmit(onSubmit)}>
        <Input
          {...register("name", { onChange: clearServerError })}
          label="Full Name"
          type="text"
          placeholder="Enter your full name"
          autoComplete="name"
          error={errors.name?.message}
          disabled={isRegistering}
        />

        <Input
          {...register("email", { onChange: clearServerError })}
          label="Email"
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
          error={errors.email?.message}
          disabled={isRegistering}
        />

        <Input
          {...register("password", { onChange: clearServerError })}
          label="Password"
          type="password"
          placeholder="Enter your password"
          autoComplete="new-password"
          helperText="Use at least 8 characters."
          error={errors.password?.message}
          disabled={isRegistering}
        />

        <Input
          {...register("confirmPassword", { onChange: clearServerError })}
          label="Confirm Password"
          type="password"
          placeholder="Confirm your password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          disabled={isRegistering}
        />

        <Select
          {...register("role", { onChange: clearServerError })}
          label="Account Role"
          placeholder="Select your role"
          options={roleOptions}
          // helperText="Organizers create and manage events, while attendees browse and book events."
          error={errors.role?.message}
          disabled={isRegistering}
        />

        {registerError && (
          <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {registerError.message}
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          isLoading={isRegistering}
          loadingText="Creating account..."
        >
          Register
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link
          to={ROUTE_PATHS.AUTH.LOGIN}
          state={getPostAuthNavigationState(location.state)}
          className="text-blue-600 underline-offset-2 hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
        >
          Already have an account? Login
        </Link>
      </p>
    </section>
  );
}
