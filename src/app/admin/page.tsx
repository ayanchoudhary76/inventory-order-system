import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../lib/auth';
import { getDashboardStats, getRecentOrders } from '../../lib/api/dashboard';
import { formatINR } from '../../lib/units';

function statusBadge(status: string) {
  if (status === 'pending') return 'bg-amber-100 text-amber-700';
  if (status === 'confirmed') return 'bg-blue-100 text-blue-700';
  if (status === 'fulfilled') return 'bg-green-100 text-green-700';
  return 'bg-red-100 text-red-600';
}

const statCards = [
    { key: 'products', icon: '📦', label: 'Total Products', bg: 'bg-blue-100', iconBg: 'bg-blue-50' },
    { key: 'pending', icon: '⏳', label: 'Pending Orders', bg: 'bg-amber-100', iconBg: 'bg-amber-50' },
    { key: 'revenue', icon: '₹', label: 'Revenue This Month', bg: 'bg-green-100', iconBg: 'bg-green-50' },
    { key: 'lowStock', icon: '⚡', label: 'Low Stock Items', bg: 'bg-red-100', iconBg: 'bg-red-50' },
];

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== 'admin') {
    redirect('/login');
  }

  const stats = await getDashboardStats();
  const recentOrders = await getRecentOrders(10);

  return (
    <div>
      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <div className={`w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-xl`}>📦</div>
            <p className="text-3xl font-bold text-slate-900 mt-4">{stats.activeProducts}</p>
            <p className="text-sm text-slate-500 mt-1">Active Products</p>
            <p className="text-xs text-slate-400 mt-0.5">{stats.totalProducts} total</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <div className={`w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-xl`}>📋</div>
            <p className={`text-3xl font-bold mt-4 ${stats.pendingOrders > 0 ? 'text-amber-600' : 'text-slate-900'}`}>{stats.pendingOrders}</p>
            <p className="text-sm text-slate-500 mt-1">Pending Orders</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <div className={`w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center text-xl`}>₹</div>
            <p className="text-3xl font-bold text-slate-900 mt-4">{formatINR(stats.revenueThisMonthPaise)}</p>
            <p className="text-sm text-slate-500 mt-1">Revenue This Month</p>
            <p className="text-xs text-slate-400 mt-0.5">{stats.totalOrdersThisMonth} orders</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <div className={`w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center text-xl`}>⚡</div>
            <p className={`text-3xl font-bold mt-4 ${stats.lowStockCount > 0 ? 'text-red-600' : 'text-slate-900'}`}>{stats.lowStockCount}</p>
            <p className="text-sm text-slate-500 mt-1">Low Stock Items</p>
            {stats.lowStockCount > 0 && (
                <a href="/admin/inventory" className="text-xs text-purple-600 font-medium hover:text-purple-800 mt-1 inline-block">
                    View Inventory →
                </a>
            )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
        <div className="px-6 py-5 flex items-center justify-between border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Recent Orders</h2>
            <p className="text-sm text-slate-500">Latest order activity from sellers</p>
          </div>
          <a href="/admin/orders" className="text-sm font-semibold text-purple-600 hover:text-purple-800 transition-colors">
            View All →
          </a>
        </div>
        {recentOrders.length === 0 ? (
          <div className="px-6 py-12 text-center text-slate-400">
            No orders yet. Sellers can start placing quotations.
          </div>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Order #</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Seller</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Items</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Total</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs text-slate-500">{order.id.slice(0, 8)}...</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{order.user_name}</td>
                  <td className="px-6 py-4 text-slate-500 text-xs">{new Date(order.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="px-6 py-4 text-right text-slate-700 tabular-nums">{order.item_count}</td>
                  <td className="px-6 py-4 text-right font-medium text-slate-900 tabular-nums">{formatINR(order.total_amount_paise)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
