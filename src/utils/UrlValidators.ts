const HTTP_URL_PATTERN = /^https?:\/\/\S+$/i;
const IPV4_PATTERN = /^\d{1,3}(\.\d{1,3}){3}$/;
const DOMAIN_PATTERN =
  /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;

export function isValidUrlFormat(value: string): boolean {
  const trimmedValue = value.trim();
  if (!HTTP_URL_PATTERN.test(trimmedValue)) {
    return false;
  }

  try {
    const parsedUrl = new URL(trimmedValue);
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return false;
    }

    if (parsedUrl.username !== "" || parsedUrl.password !== "") {
      return false;
    }

    return isValidHost(parsedUrl.hostname);
  } catch {
    return false;
  }
}

function isValidHost(host: string): boolean {
  if (host === "") {
    return false;
  }

  return IPV4_PATTERN.test(host) || DOMAIN_PATTERN.test(host);
}
