interface SafeUrlOptions {
  allowHttp?: boolean;
}

export function safeExternalUrl(value: string | null | undefined, options: SafeUrlOptions = {}): string | null {
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || (options.allowHttp === true && url.protocol === "http:")) {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}
