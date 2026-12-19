"use client"

import { useState } from "react"

import type { Dictionary } from "@lib/i18n"
import type { SocialProvider } from "@lib/util/social-providers"
import Register from "@modules/account/components/register"
import Login from "@modules/account/components/login"

export enum LOGIN_VIEW {
  SIGN_IN = "sign-in",
  REGISTER = "register",
}

type Props = {
  dict: Dictionary
  providers: SocialProvider[]
}

const LoginTemplate = ({ dict, providers }: Props) => {
  const [currentView, setCurrentView] = useState("sign-in")

  return (
    <div className="w-full flex justify-start px-8 py-8">
      {currentView === "sign-in" ? (
        <Login
          setCurrentView={setCurrentView}
          dict={dict}
          providers={providers}
        />
      ) : (
        <Register setCurrentView={setCurrentView} />
      )}
    </div>
  )
}

export default LoginTemplate
