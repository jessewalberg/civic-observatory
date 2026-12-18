import {
	BarChart3,
	Bell,
	Building2,
	ClipboardList,
	Clock,
	Search,
	Server,
	Users,
} from "lucide-react";
import { QuickLink } from "./adminWidgets";

export function AdminQuickLinks() {
	return (
		<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-8 gap-4 mb-8">
			<QuickLink
				to="/admin/municipalities"
				icon={Building2}
				label="Municipalities"
				description="Manage locations"
			/>
			<QuickLink
				to="/admin/users"
				icon={Users}
				label="Users"
				description="User management"
			/>
			<QuickLink
				to="/admin/scrapers"
				icon={Server}
				label="Scrapers"
				description="Scraper status"
			/>
			<QuickLink
				to="/admin/coverage"
				icon={BarChart3}
				label="Coverage"
				description="Health table"
			/>
			<QuickLink
				to="/admin/coverage-requests"
				icon={ClipboardList}
				label="Requests"
				description="Coverage queue"
			/>
			<QuickLink
				to="/admin/alerts"
				icon={Bell}
				label="Alerts"
				description="Delivery health"
			/>
			<QuickLink
				to="/admin/jobs"
				icon={Clock}
				label="Jobs"
				description="Failures + recovery"
			/>
			<QuickLink
				to="/admin/investigations"
				icon={Search}
				label="Investigate"
				description="Requeue + audit"
			/>
			<QuickLink
				to="/explore"
				icon={BarChart3}
				label="Explore"
				description="Public view"
			/>
		</div>
	);
}
