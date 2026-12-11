// Hands a success message from a modal (order editor) to the table it returns to.
let pendingNotice = null;

export function leaveNotice(text) {
  pendingNotice = text;
}

export function takeNotice() {
  const text = pendingNotice;
  pendingNotice = null;
  return text;
}
