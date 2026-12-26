import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "@/api/api";
import { useAuth } from "@/contexts/useAuth";
import { AuthLayout } from "@/layouts/AuthLayout";
import { register } from "@/services/auth.service";

type RegisterFormState = {
  fullName: string;
  email: string;
  accountType: "client" | "provider";
  password: string;
  confirmPassword: string;
};

type RegisterFormErrors = Partial<Record<keyof RegisterFormState, string>>;

const initialFormState: RegisterFormState = {
  fullName: "",
  email: "",
  accountType: "client",
  password: "",
  confirmPassword: "",
};

const getEmailSuffix = (accountType: RegisterFormState["accountType"]) => `@${accountType}.com`;

const formatEmailWithAccountType = (
  value: string,
  accountType: RegisterFormState["accountType"],
): string => {
  const trimmedValue = value.trim().toLowerCase();

  if (!trimmedValue) {
    return "";
  }

  const localPart = trimmedValue.split("@")[0]?.replace(/[^a-z0-9._-]/g, "") ?? "";

  if (!localPart) {
    return "";
  }

  return `${localPart}${getEmailSuffix(accountType)}`;
};

const validateForm = (values: RegisterFormState): RegisterFormErrors => {
  const errors: RegisterFormErrors = {};

  if (!values.fullName.trim()) {
    errors.fullName = "Full name is required.";
  } else if (values.fullName.trim().length < 3) {
    errors.fullName = "Full name must be at least 3 characters.";
  }

  if (!values.email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^\S+@\S+\.\S+$/.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password.trim()) {
    errors.password = "Password is required.";
  } else if (values.password.trim().length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  if (!values.confirmPassword.trim()) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
};

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const [formValues, setFormValues] = useState<RegisterFormState>(initialFormState);
  const [formErrors, setFormErrors] = useState<RegisterFormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: keyof RegisterFormState) => {
    if (formErrors[field]) {
      setFormErrors((current) => ({
        ...current,
        [field]: undefined,
      }));
    }
  };

  const handleEmailChange = (value: string) => {
    setFormValues((current) => ({
      ...current,
      email: formatEmailWithAccountType(value, current.accountType),
    }));

    clearFieldError("email");

    if (submitError) {
      setSubmitError("");
    }
  };

  const handleAccountTypeChange = (accountType: RegisterFormState["accountType"]) => {
    setFormValues((current) => ({
      ...current,
      accountType,
      email: current.email ? formatEmailWithAccountType(current.email, accountType) : "",
    }));

    clearFieldError("accountType");
    clearFieldError("email");

    if (submitError) {
      setSubmitError("");
    }
  };

  const handleChange = <T extends keyof RegisterFormState>(field: T, value: RegisterFormState[T]) => {
    setFormValues((current) => ({
      ...current,
      [field]: value,
    }));

    clearFieldError(field);

    if (submitError) {
      setSubmitError("");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const errors = validateForm(formValues);
    setFormErrors(errors);
    setSubmitError("");
    setSuccessMessage("");

    if (Object.keys(errors).length > 0) {
      const field = event.currentTarget.elements.namedItem(Object.keys(errors)[0]);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await register({
        fullName: formValues.fullName.trim(),
        email: formValues.email.trim(),
        password: formValues.password,
        accountType: formValues.accountType,
      });

      saveSession(response);

      setSuccessMessage(response.message || "Registration successful.");
      setFormValues(initialFormState);
      navigate("/login");
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
        return;
      }

      setSubmitError("Something went wrong during registration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <section className="section auth-page">
        <div className="container auth-page__grid">
          <aside className="auth-page__intro">
            <img src="/images/house-small.webp" alt="" width="720" height="720" />
            <h2>Join QuickFix</h2>
            <p>Book local help as a client or list your services as a provider.</p>
          </aside>
          <div className="auth-card">
            <div className="auth-card__header">
              <h1>Create account</h1>
              <p>Fill in the basics to get started with QuickFix.</p>
            </div>

            <form className="auth-form" noValidate onSubmit={handleSubmit}>
              <label className="auth-form__field">
                <span>Full name</span>
                <input
                  aria-invalid={Boolean(formErrors.fullName)}
                  className={formErrors.fullName ? "auth-form__input auth-form__input--error" : "auth-form__input"}
                  autoComplete="name" name="fullName"
                  placeholder="Enter your full name"
                  type="text"
                  value={formValues.fullName}
                  onChange={(event) => handleChange("fullName", event.target.value)}
                />
                {formErrors.fullName ? (
                  <small role="alert" className="auth-form__error">{formErrors.fullName}</small>
                ) : null}
              </label>

              <label className="auth-form__field">
                <span>Account type</span>
                <select
                  className="auth-form__input"
                  name="accountType"
                  value={formValues.accountType}
                  onChange={(event) => handleAccountTypeChange(event.target.value as RegisterFormState["accountType"])}
                >
                  <option value="client">Client</option>
                  <option value="provider">Provider</option>
                </select>
              </label>

              <label className="auth-form__field">
                <span>Email address</span>
                <input
                  autoComplete="email"
                  aria-invalid={Boolean(formErrors.email)}
                  className={formErrors.email ? "auth-form__input auth-form__input--error" : "auth-form__input"}
                  name="email"
                  placeholder={`mehmet${getEmailSuffix(formValues.accountType)}`}
                  type="email"
                  value={formValues.email}
                  onChange={(event) => handleEmailChange(event.target.value)}
                />
                <small className="auth-form__hint">
                  Email domain follows your account type: {getEmailSuffix(formValues.accountType)}
                </small>
                {formErrors.email ? <small role="alert" className="auth-form__error">{formErrors.email}</small> : null}
              </label>

              <label className="auth-form__field">
                <span>Password</span>
                <input
                  autoComplete="new-password"
                  aria-invalid={Boolean(formErrors.password)}
                  className={formErrors.password ? "auth-form__input auth-form__input--error" : "auth-form__input"}
                  name="password"
                  placeholder="Create a password"
                  type="password"
                  value={formValues.password}
                  onChange={(event) => handleChange("password", event.target.value)}
                />
                {formErrors.password ? (
                  <small role="alert" className="auth-form__error">{formErrors.password}</small>
                ) : null}
              </label>

              <label className="auth-form__field">
                <span>Confirm password</span>
                <input
                  autoComplete="new-password"
                  aria-invalid={Boolean(formErrors.confirmPassword)}
                  className={formErrors.confirmPassword ? "auth-form__input auth-form__input--error" : "auth-form__input"}
                  name="confirmPassword"
                  placeholder="Repeat your password"
                  type="password"
                  value={formValues.confirmPassword}
                  onChange={(event) => handleChange("confirmPassword", event.target.value)}
                />
                {formErrors.confirmPassword ? (
                  <small role="alert" className="auth-form__error">{formErrors.confirmPassword}</small>
                ) : null}
              </label>

              <button className="button auth-form__submit" disabled={isSubmitting} type="submit">
                {isSubmitting ? "Creating account..." : "Register"}
              </button>

              {submitError ? <p role="alert" className="auth-form__error">{submitError}</p> : null}
              {successMessage ? <p role="status" className="auth-form__success">{successMessage}</p> : null}
            </form>

            <p className="auth-card__footer">
              Already have an account? <Link to="/login">Sign in here</Link>.
            </p>
          </div>
        </div>
      </section>
    </AuthLayout>
  );
};
