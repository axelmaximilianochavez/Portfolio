// Landfall invite links come here: /landfall/join?t=<token>.
// Chat apps only make https links tappable, so this page opens the app
// at landfall://j/<token>. The Landfall repo has the rest (lib/invite.ts).
const token = new URLSearchParams(location.search).get("t") ?? "";
const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);

if (valid) {
  const appUrl = `landfall://j/${token}`;
  const button = document.getElementById("open");
  button.href = appUrl;
  button.hidden = false;
  // Try at once. Some browsers need a tap, so the button stays.
  location.href = appUrl;
} else {
  document.getElementById("title").textContent = "This invite link is broken";
  document.getElementById("message").textContent =
    "Ask for the link again, and open it the whole way.";
  document.getElementById("note").hidden = true;
}
