import type { INodeTypeBaseDescription } from "n8n-workflow";
import { ZernioV2 } from "../v2/ZernioV2";

// Reuse the v2 API operations without changing how saved v1 and v2 nodes authenticate.
export class ZernioV3 extends ZernioV2 {
  constructor(baseDescription: INodeTypeBaseDescription) {
    super(baseDescription);
    this.description = {
      ...this.description,
      version: 3,
      description: "Schedule social posts, manage profiles and messages, and track engagement",
      credentials: ["zernioApi", "lateApi"].map((name) => ({
        name,
        required: true,
        displayOptions: { show: { authentication: [name] } },
      })),
      properties: [
        {
          displayName: "Authentication",
          name: "authentication",
          type: "options",
          noDataExpression: true,
          options: [
            { name: "Zernio API", value: "zernioApi" },
            { name: "Late API (Legacy)", value: "lateApi" },
          ],
          default: "zernioApi",
          description: "Choose Late API to reuse a credential saved before Late became Zernio",
        },
        ...this.description.properties,
      ],
    };
  }
}
