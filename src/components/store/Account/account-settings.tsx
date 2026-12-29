"use client";

import { useActionState } from "react";
import { LogOut } from "lucide-react";
import {
  changePasswordAction,
  logoutAllDevicesAction,
  updateProfileAction,
  type AuthActionState,
} from "@/server/actions/auth.actions";

const initialState: AuthActionState = {};

export function AccountSettings({
  initialName,
  initialPhone,
  email,
}: {
  initialName: string;
  initialPhone: string;
  email: string;
}) {
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfileAction,
    initialState,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePasswordAction,
    initialState,
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Profile Form */}
      <form
        action={profileAction}
        className="space-y-4 rounded-xl border border-border bg-card p-6"
      >
        <div>
          <h3 className="font-serif text-xl font-semibold text-espresso">
            Profile Details
          </h3>
          <p className="mt-1 text-xs text-taupe">
            Update your name and Bangladesh mobile number.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-taupe">Email</label>
          <input
            type="email"
            value={email}
            disabled
            className="w-full rounded-md border border-border bg-secondary/60 px-3 py-2 text-sm text-taupe"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-name"
            className="text-xs font-medium text-espresso"
          >
            Full name
          </label>
          <input
            id="profile-name"
            name="name"
            type="text"
            required
            defaultValue={profileState.values?.name ?? initialName}
            className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
          {profileState.fieldErrors?.name ? (
            <p className="text-xs text-red-700">
              {profileState.fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-phone"
            className="text-xs font-medium text-espresso"
          >
            Mobile number (BD)
          </label>
          <input
            id="profile-phone"
            name="phone"
            type="tel"
            required
            defaultValue={profileState.values?.phone ?? initialPhone}
            placeholder="01XXXXXXXXX"
            className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
          {profileState.fieldErrors?.phone ? (
            <p className="text-xs text-red-700">
              {profileState.fieldErrors.phone}
            </p>
          ) : null}
        </div>

        {profileState.error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
            {profileState.error}
          </p>
        ) : null}
        {profileState.success ? (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {profileState.success}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={profilePending}
          className="rounded-md bg-espresso px-4 py-2 text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60"
        >
          {profilePending ? "Saving..." : "Save Profile"}
        </button>
      </form>

      {/* Password & Security Form */}
      <div className="space-y-4 rounded-xl border border-border bg-card p-6">
        <form action={passwordAction} className="space-y-4">
          <div>
            <h3 className="font-serif text-xl font-semibold text-espresso">
              Change Password
            </h3>
            <p className="mt-1 text-xs text-taupe">
              Changing your password signs out your other devices.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="current-password"
              className="text-xs font-medium text-espresso"
            >
              Current password
            </label>
            <input
              id="current-password"
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
            />
            {passwordState.fieldErrors?.currentPassword ? (
              <p className="text-xs text-red-700">
                {passwordState.fieldErrors.currentPassword}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="new-password"
              className="text-xs font-medium text-espresso"
            >
              New password
            </label>
            <input
              id="new-password"
              name="newPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
            />
            {passwordState.fieldErrors?.newPassword ? (
              <p className="text-xs text-red-700">
                {passwordState.fieldErrors.newPassword}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-new-password"
              className="text-xs font-medium text-espresso"
            >
              Confirm new password
            </label>
            <input
              id="confirm-new-password"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
            />
            {passwordState.fieldErrors?.confirmPassword ? (
              <p className="text-xs text-red-700">
                {passwordState.fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          {passwordState.error ? (
            <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
              {passwordState.error}
            </p>
          ) : null}
          {passwordState.success ? (
            <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {passwordState.success}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={passwordPending}
            className="rounded-md bg-espresso px-4 py-2 text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60"
          >
            {passwordPending ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="border-t border-border pt-4">
          <form action={logoutAllDevicesAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 text-xs font-medium text-taupe underline-offset-4 transition hover:text-espresso hover:underline"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log out of all devices
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
