import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from "n8n-workflow";

/**
 * Legacy credential type kept for backward compatibility.
 *
 * Zernio was formerly called Late. Credentials saved with versions <= 0.9.x use
 * the type name "lateApi" and are referenced by the hidden legacy "late" node,
 * so this type must stay registered. New workflows use "zernioApi".
 */
export class LateApi implements ICredentialType {
  name = "lateApi";

  displayName = "Zernio Legacy API";

  icon = {
    light: "file:../icons/zernio.svg",
    dark: "file:../icons/zernio.svg",
  } as const;

  documentationUrl = "https://docs.zernio.com#authentication";

  properties: INodeProperties[] = [
    {
      displayName: "API Key",
      name: "apiKey",
      type: "string",
      typeOptions: { password: true },
      default: "",
      description:
        'Your Zernio API key. Generate one from your Zernio dashboard at zernio.com/dashboard. Use the raw token without "Bearer " prefix.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: {
        Authorization: '={{ "Bearer " + $credentials.apiKey }}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: "https://zernio.com/",
      url: "/api/v1/usage-stats",
      method: "GET",
    },
  };
}
