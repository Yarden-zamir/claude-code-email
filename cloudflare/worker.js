export default {
  async email(message, env) {
    await message.forward(env.FORWARD_TO); // If this fails, the sender's server tries again later.
    try {
      const res = await fetch(env.SCRIPT_URL, { method: "POST", body: "", redirect: "manual", signal: AbortSignal.timeout(20000) });
      const login = (res.headers.get("location") ?? "").includes("accounts.google.com"); // The web app is not open to Anyone.
      if (res.status >= 400 || login) console.error("The bell did not ring", res.status);
    } catch (error) {
      console.error("The bell did not ring", error); // The timer finds the email anyway.
    }
  },
};
