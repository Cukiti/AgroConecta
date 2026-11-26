type ThreadCue = { chatUnseen?: boolean; unseen?: boolean };

export function hasUnreadMessages(thread: ThreadCue) {
  return thread.chatUnseen ?? thread.unseen ?? false;
}
