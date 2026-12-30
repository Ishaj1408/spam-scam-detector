export interface LookalikeMatch {
  part: string;
  brand: string;
}

export function isLookalikeDomain(domain: string, brands: string[]): boolean {
  return findLookalikeMatch(domain, brands) !== undefined;
}

export function findLookalikeMatch(
  domain: string,
  brands: string[]
): LookalikeMatch | undefined {
  const normalizedDomain = domain.toLowerCase();

  for (const brand of brands) {
    if (isOfficialBrandHost(normalizedDomain, brand)) {
      continue;
    }

    if (hostContainsBrand(normalizedDomain, brand)) {
      return { part: brand, brand };
    }

    const labels = normalizedDomain.split(".");
    for (const label of labels) {
      for (const part of label.split(/[-_]/)) {
        if (part === brand || isCloseToBrand(part, brand)) {
          return { part, brand };
        }
      }
    }
  }

  return undefined;
}

const TWO_PART_SUFFIXES = ["co.in", "co.uk", "com.au", "co.jp"];

export function registrableDomainOf(host: string): string {
  const labels = host.toLowerCase().split(".").filter((label) => label !== "");
  if (labels.length < 2) {
    return host.toLowerCase();
  }

  const lastTwo = labels.slice(-2).join(".");
  if (labels.length >= 3 && TWO_PART_SUFFIXES.includes(lastTwo)) {
    return labels.slice(-3).join(".");
  }

  return lastTwo;
}

function isOfficialBrandHost(domain: string, brand: string): boolean {
  const registrableDomain = registrableDomainOf(domain);
  return (
    registrableDomain === `${brand}.com` ||
    registrableDomain.startsWith(`${brand}.`)
  );
}

function hostContainsBrand(domain: string, brand: string): boolean {
  return domain.split(".").some((label) => {
    const parts = label.split(/[-_]/);
    return parts.includes(brand) || label.includes(brand);
  });
}

function isCloseToBrand(label: string, brand: string): boolean {
  const simplifiedLabel = label.replace(/[^a-z0-9]/g, "");
  if (simplifiedLabel === "" || simplifiedLabel === brand) {
    return false;
  }

  const distance = levenshteinDistance(simplifiedLabel, brand);
  return distance > 0 && distance <= maxDistanceForBrand(brand);
}

function maxDistanceForBrand(brand: string): number {
  if (brand.length <= 3) {
    return 0;
  }
  if (brand.length === 4) {
    return 1;
  }

  return 2;
}

function levenshteinDistance(left: string, right: string): number {
  const rows = left.length + 1;
  const columns = right.length + 1;
  const distances: number[][] = Array.from({ length: rows }, () =>
    Array(columns).fill(0)
  );

  for (let row = 0; row < rows; row += 1) {
    distances[row][0] = row;
  }
  for (let column = 0; column < columns; column += 1) {
    distances[0][column] = column;
  }

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      distances[row][column] = Math.min(
        distances[row - 1][column] + 1,
        distances[row][column - 1] + 1,
        distances[row - 1][column - 1] + substitutionCost
      );
    }
  }

  return distances[left.length][right.length];
}
