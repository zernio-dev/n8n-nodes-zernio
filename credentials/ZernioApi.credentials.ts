import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from "n8n-workflow";

export class ZernioApi implements ICredentialType {
  name = "zernioApi";

  displayName = "Zernio API";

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

  // Send Authorization: Bearer <token> on every request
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
