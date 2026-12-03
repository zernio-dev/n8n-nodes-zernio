import type { ZernioResourceModule } from "../types";

export const usersResource: ZernioResourceModule = {
	operations: [
		{
			name: "List",
			value: "list",
			action: "List users",
			routing: {
				request: {
					method: "GET",
					url: "/users",
				},
			},
		},
		{
			name: "Get",
			value: "get",
			action: "Get user",
			routing: {
				request: {
					method: "GET",
					url: "=/users/{{ $parameter.userId }}",
				},
			},
		},
	],

	fields: [
		{
			displayName: "User ID",
			name: "userId",
			type: "string",
			default: "",
			displayOptions: {
				show: {
					resource: ["users"],
					operation: ["get"],
				},
			},
			description: "The user ID to retrieve. Get IDs from the 'List' operation.",
			required: true,
		},
	],
};