type ClerkNameSource = {
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  fullName: string | null;
  primaryEmailAddress: { emailAddress: string } | null;
  externalAccounts?: Array<{
    firstName?: string | null;
    lastName?: string | null;
  }>;
};

function cleanNamePart(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || trimmed.toLowerCase() === "null") return "";
  return trimmed;
}

export function displayNameFromClerkUser(user: ClerkNameSource) {
  const direct = [cleanNamePart(user.firstName), cleanNamePart(user.lastName)]
    .filter(Boolean)
    .join(" ");
  if (direct) return direct;

  const fromExternalAccount = user.externalAccounts
    ?.map((account) =>
      [cleanNamePart(account.firstName), cleanNamePart(account.lastName)]
        .filter(Boolean)
        .join(" "),
    )
    .find(Boolean);
  if (fromExternalAccount) return fromExternalAccount;

  const fullName = cleanNamePart(user.fullName);
  if (fullName && fullName.toLowerCase() !== "null null") return fullName;

  const username = cleanNamePart(user.username);
  if (username) return username;

  const emailName = user.primaryEmailAddress?.emailAddress
    .split("@")[0]
    ?.trim();
  if (emailName) return emailName;

  return "Member";
}

export function memberDisplayName(name: string | null | undefined) {
  const trimmed = name?.trim() ?? "";
  if (!trimmed || /^null(\s+null)?$/i.test(trimmed)) return "Member";
  return trimmed;
}
