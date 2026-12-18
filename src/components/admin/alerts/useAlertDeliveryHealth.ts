import { useState } from "react";
import { useRead } from "@/lib/data";
import { api } from "../../../../server/api";
import type { DeliveryHealthFilter } from "./alertTypes";

export function useAlertDeliveryHealth() {
	const [filter, setFilter] = useState<DeliveryHealthFilter>("all");
	const isAdmin = useRead(api.functions.users.queries.isAdmin, {});
	const health = useRead(api.functions.alerts.queries.getDeliveryHealth, {
		filter,
		limit: 100,
	});
	const isLoading = isAdmin === undefined || health === undefined;
	return { filter, setFilter, isAdmin, health, isLoading };
}

export type AlertsView = ReturnType<typeof useAlertDeliveryHealth>;
