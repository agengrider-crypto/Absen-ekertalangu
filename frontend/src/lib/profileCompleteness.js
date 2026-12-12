export const PROFILE_REQUIRED_FIELD_KEYS = [
  "name",
  "phone",
  "gender",
  "dob",
  "address",
];

export const PROFILE_OPTIONAL_FIELD_KEYS = [
  "education",
  "occupation",
  "parent_name",
  "hobby",
  "birthplace",
  "marital",
  "email",
];

export const PROFILE_COMPLETENESS_FIELD_KEYS = [
  ...PROFILE_REQUIRED_FIELD_KEYS,
  ...PROFILE_OPTIONAL_FIELD_KEYS,
];

export function getProfileCompleteness(profile = {}) {
  const missingFields = PROFILE_COMPLETENESS_FIELD_KEYS.filter(
    (key) => !String(profile?.[key] ?? "").trim(),
  );
  const total = PROFILE_COMPLETENESS_FIELD_KEYS.length;
  const completed = total - missingFields.length;

  return {
    completed,
    total,
    percentage: Math.round((completed / total) * 100),
    missingFields,
    firstMissing: missingFields[0] || null,
  };
}

export function hasMemberCard(user) {
  const hasPermanentQr = Boolean(user?.id && user?.roles?.includes("peserta"));
  return hasPermanentQr || Boolean(String(user?.member_id || "").trim());
}
