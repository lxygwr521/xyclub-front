export const getImageUrls = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return []
  }
  return value.filter((url): url is string => typeof url === 'string' && url.trim() !== '')
}
