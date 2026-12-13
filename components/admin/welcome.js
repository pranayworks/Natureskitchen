// The WhatsApp message a new client gets: their login link, their menu link and what to do first.
export function welcomeMessage({ shopName, email, link, menuUrl }) {
  return [
    `Welcome to Paytoken, ${shopName}! 🎟️`,
    "",
    `1) Open this link and set your password (works once, for about 1 hour):`,
    link,
    "",
    `2) Your login email: ${email}`,
    `   Sign in any time at the Paytoken website → Shop login.`,
    "",
    `3) Your customers' menu: ${menuUrl}`,
    "",
    "We'll print your QR stand and train your staff. Call or WhatsApp us any time.",
  ].join("\n");
}
export const waTo = (phone, text) => `https://wa.me/${phone ? `91${phone}` : ""}?text=${encodeURIComponent(text)}`;
