import type { ZernioResourceModule } from "../types";

export const usageResource: ZernioResourceModule = {
	operations: [
		{
			name: "Get Stats",
			value: "getStats",
			action: "Get usage statistics",
			routing: {
				request: {
					method: "GET",
					url: "/usage-stats",
				},
			},
		},
		{
			name: "Get Usage Stats",
			value: "getUsageStats",
			action: "Get plan and usage stats",
			routing: {
				request: {
					method: "GET",
					url: "/usage-stats",
				},
			},
		},
	],

	fields: [],
};