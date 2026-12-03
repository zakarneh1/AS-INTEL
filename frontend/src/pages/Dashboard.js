import { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';

import {
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Area,
    AreaChart
} from 'recharts';
import {
    FALLBACK_KPIS,
    FALLBACK_REVENUE_DATA,
    FALLBACK_PRODUCTS_DATA,
    FALLBACK_STATES_DATA,
    FALLBACK_SEGMENTS_DATA,
    FALLBACK_PAYMENTS_DATA,
} from '../lib/fallbackData';
import { 
    CurrencyDollar, 
    ShoppingCart, 
    Users, 
    Star,
    TrendUp,
    TrendDown,
    Funnel,
    DownloadSimple,
    Storefront
} from '@phosphor-icons/react';
import { 
    Select, 
    SelectContent, 
    SelectItem, 
    SelectTrigger, 
    SelectValue 
} from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';
import { Button } from '../components/ui/button';
import { useTheme } from '../context/ThemeContext';

const CHART_COLORS = {
    light: {
        primary: '#002FA7',
        secondary: '#10B981',
        tertiary: '#F59E0B',
        quaternary: '#8B5CF6',
        grid: '#E4E4E7',
        text: '#52525B'
    },
    dark: {
        primary: '#3B82F6',
        secondary: '#34D399',
        tertiary: '#FBBF24',
        quaternary: '#A78BFA',
        grid: '#27272A',
        text: '#A1A1AA'
    }
};

const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4'];
const DEFAULT_START_INDEX = 0;
const DEFAULT_END_INDEX = FALLBACK_REVENUE_DATA.length - 1;

const formatPeriodLabel = (item = {month: 'No data', year: ''}) => `${item.month} ${String(item.year).slice(-2)}`;
const formatPercentChange = (value) => `${value >= 0 ? '+' : '-'}${Math.abs(value).toFixed(2)}%`;

const KPICard = ({ title, value, change, icon: Icon, loading, prefix = '' }) => {
    const isPositive = change >= 0;
    
    if (loading) {
        return (
            <div className="border border-border rounded-md p-6 bg-card">
                <Skeleton className="h-4 w-24 mb-4" />
                <Skeleton className="h-10 w-32 mb-2" />
                <Skeleton className="h-4 w-20" />
            </div>
        );
    }

    return (
        <div className="border border-border rounded-md p-6 bg-card card-hover" data-testid={`kpi-${title.toLowerCase().replace(/ /g, '-')}`}>
            <div className="flex items-center justify-between mb-4">
                <span className="section-label">{title}</span>
                <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
                    <Icon size={20} weight="duotone" className="text-primary" />
                </div>
            </div>
            <p className="kpi-value mb-2" data-testid={`kpi-value-${title.toLowerCase().replace(/ /g, '-')}`}>
                {prefix}{value}
            </p>
            {change !== undefined && (
                <div className="flex items-center gap-1">
                    {isPositive ? (
                        <TrendUp size={16} weight="bold" className="text-green-500" />
                    ) : (
                        <TrendDown size={16} weight="bold" className="text-red-500" />
                    )}
                    <span className={`text-sm font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                        {formatPercentChange(change)}
                    </span>
                    <span className="text-sm text-muted-foreground ml-1">vs last period</span>
                </div>
            )}
        </div>
    );
};

// Custom tooltip component with better formatting
const RevenueTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-card border border-border rounded-md p-4 shadow-lg">
                <p className="font-semibold text-foreground mb-2">{data.month} {data.year}</p>
                <div className="space-y-1">
                    <p className="text-sm">
                        <span className="text-muted-foreground">Revenue: </span>
                        <span className="font-mono font-medium text-primary">
                            R$ {data.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                    </p>
                    <p className="text-sm">
                        <span className="text-muted-foreground">Orders: </span>
                        <span className="font-mono font-medium">
                            {data.orders.toLocaleString('pt-BR')}
                        </span>
                    </p>
                    <p className="text-sm">
                        <span className="text-muted-foreground">Avg Order: </span>
                        <span className="font-mono font-medium">
                            R$ {(data.revenue / data.orders).toFixed(2)}
                        </span>
                    </p>
                </div>
            </div>
        );
    }
    return null;
};

const ProductTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-card border border-border rounded-md p-4 shadow-lg">
                <p className="font-semibold text-foreground mb-2 capitalize">
                    {data.category.replace(/_/g, ' ')}
                </p>
                <div className="space-y-1">
                    <p className="text-sm">
                        <span className="text-muted-foreground">Orders: </span>
                        <span className="font-mono font-medium">{data.sales.toLocaleString('pt-BR')}</span>
                    </p>
                    <p className="text-sm">
                        <span className="text-muted-foreground">Revenue: </span>
                        <span className="font-mono font-medium text-primary">
                            R$ {data.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                    </p>
                </div>
            </div>
        );
    }
    return null;
};

const StateTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-card border border-border rounded-md p-4 shadow-lg">
                <p className="font-semibold text-foreground mb-2">{data.state_name} ({data.state})</p>
                <div className="space-y-1">
                    <p className="text-sm">
                        <span className="text-muted-foreground">Revenue: </span>
                        <span className="font-mono font-medium text-primary">
                            R$ {data.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                    </p>
                    <p className="text-sm">
                        <span className="text-muted-foreground">Orders: </span>
                        <span className="font-mono font-medium">{data.sales.toLocaleString('pt-BR')}</span>
                    </p>
                    <p className="text-sm">
                        <span className="text-muted-foreground">Customers: </span>
                        <span className="font-mono font-medium">{data.customers.toLocaleString('pt-BR')}</span>
                    </p>
                </div>
            </div>
        );
    }
    return null;
};

export default function Dashboard() {
    const { theme } = useTheme();
    const colors = CHART_COLORS[theme];
    
    const [kpis, setKpis] = useState(FALLBACK_KPIS);
    const [revenueData, setRevenueData] = useState(FALLBACK_REVENUE_DATA);
    const [filteredRevenueData, setFilteredRevenueData] = useState(FALLBACK_REVENUE_DATA);
    const [productsData, setProductsData] = useState(FALLBACK_PRODUCTS_DATA);
    const [statesData, setStatesData] = useState(FALLBACK_STATES_DATA);
    const [filteredStatesData, setFilteredStatesData] = useState(FALLBACK_STATES_DATA);
    const [segmentsData, setSegmentsData] = useState(FALLBACK_SEGMENTS_DATA);
    const [paymentsData, setPaymentsData] = useState(FALLBACK_PAYMENTS_DATA);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('Illustrative demo data while the live analysis loads.');
    const [startIndex, setStartIndex] = useState(DEFAULT_START_INDEX);
    const [endIndex, setEndIndex] = useState(DEFAULT_END_INDEX);
    const [comparisonMode, setComparisonMode] = useState('previous-window');

    const normalizeStateCode = (value) => String(value || '').trim().toUpperCase();
    const normalizeStateValue = (value) => {
        if (String(value || '').trim().toLowerCase() === 'all') {
            return 'all';
        }
        const normalized = normalizeStateCode(value);
        return normalized || 'all';
    };
    
    const [state, setState] = useState('all');
    useEffect(() => {
        let mounted = true;

        const fetchData = async () => {
            setError('Illustrative demo data while the live analysis loads. These sample figures are not verified Olist totals.');

            try {
                const [kpisRes, revenueRes, productsRes, statesRes, segmentsRes, paymentsRes] = await Promise.all([
                    apiClient.get('/dashboard/kpis'),
                    apiClient.get('/dashboard/revenue'),
                    apiClient.get('/dashboard/products'),
                    apiClient.get('/dashboard/states'),
                    apiClient.get('/dashboard/segments'),
                    apiClient.get('/dashboard/payments'),
                ]);

                if (!mounted) return;

                setError('Published demonstration dataset. The API is connected; these stored example figures are not a live business feed.');
                setKpis(kpisRes.data || FALLBACK_KPIS);
                setRevenueData(Array.isArray(revenueRes.data) && revenueRes.data.length > 0 ? revenueRes.data : FALLBACK_REVENUE_DATA);
                setProductsData(Array.isArray(productsRes.data) ? productsRes.data : FALLBACK_PRODUCTS_DATA);
                setStatesData(
                    Array.isArray(statesRes.data)
                        ? statesRes.data.map((item) => ({
                              ...item,
                              state: normalizeStateCode(item.state),
                              state_name: item.state_name || normalizeStateCode(item.state),
                          }))
                        : FALLBACK_STATES_DATA
                );
                setSegmentsData(Array.isArray(segmentsRes.data) ? segmentsRes.data : FALLBACK_SEGMENTS_DATA);
                setPaymentsData(Array.isArray(paymentsRes.data) ? paymentsRes.data : FALLBACK_PAYMENTS_DATA);
            } catch (err) {
                if (!mounted) return;

                console.error('Error fetching dashboard data:', err);
                setError('Illustrative demo data. The live analysis is temporarily unavailable.');
                setKpis(FALLBACK_KPIS);
                setRevenueData(FALLBACK_REVENUE_DATA);
                setProductsData(FALLBACK_PRODUCTS_DATA);
                setStatesData(FALLBACK_STATES_DATA);
                setSegmentsData(FALLBACK_SEGMENTS_DATA);
                setPaymentsData(FALLBACK_PAYMENTS_DATA);
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        fetchData();

        return () => {
            mounted = false;
        };
    }, []);


    const normalizedStartIndex = Math.min(startIndex, endIndex);
    const normalizedEndIndex = Math.max(startIndex, endIndex);

    // Filter revenue data when the selected time window changes
    useEffect(() => {
        setFilteredRevenueData(revenueData.slice(normalizedStartIndex, normalizedEndIndex + 1));
    }, [normalizedStartIndex, normalizedEndIndex, revenueData]);

    // Filter states data when state changes
    useEffect(() => {
        if (state === 'all') {
            setFilteredStatesData(statesData);
        } else {
            const selected = normalizeStateCode(state);
            setFilteredStatesData(statesData.filter(d => normalizeStateCode(d.state) === selected));
        }
    }, [state, statesData]);

    const revenueChartData = filteredRevenueData.map((d) => ({
        ...d,
        period: formatPeriodLabel(d),
    }));

    const comparisonWindowSize = filteredRevenueData.length;
    const previousWindowEndIndex = normalizedStartIndex - 1;
    const previousWindowStartIndex = Math.max(0, previousWindowEndIndex - comparisonWindowSize + 1);
    const comparisonRevenueData = comparisonMode === 'previous-window' && previousWindowEndIndex >= 0
        ? revenueData.slice(previousWindowStartIndex, previousWindowEndIndex + 1)
        : [];

    const hasComparison = comparisonMode === 'previous-window' && comparisonRevenueData.length === comparisonWindowSize && comparisonWindowSize > 0 && state === 'all';

    const currentRevenue = filteredRevenueData.reduce((sum, item) => sum + item.revenue, 0);
    const currentOrders = filteredRevenueData.reduce((sum, item) => sum + item.orders, 0);
    const comparisonRevenue = comparisonRevenueData.reduce((sum, item) => sum + item.revenue, 0);
    const comparisonOrders = comparisonRevenueData.reduce((sum, item) => sum + item.orders, 0);
    const revenueChange = hasComparison && comparisonRevenue > 0 ? ((currentRevenue - comparisonRevenue) / comparisonRevenue) * 100 : undefined;
    const ordersChange = hasComparison && comparisonOrders > 0 ? ((currentOrders - comparisonOrders) / comparisonOrders) * 100 : undefined;

    const stateOptions = Array.from(
        new Map(
            statesData.map((item) => [normalizeStateCode(item.state), item.state_name || normalizeStateCode(item.state)])
        ).entries()
    )
        .filter(([code]) => code && code !== 'ALL')
        .sort((a, b) => a[1].localeCompare(b[1]));

    const selectedStateSummary = state === 'all'
        ? null
        : statesData.find((item) => normalizeStateCode(item.state) === normalizeStateCode(state));

    const downloadCsv = (rows, headers, filename) => {
        let csvContent = headers.join(',') + '\n';
        rows.forEach(row => {
            csvContent += row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',') + '\n';
        });
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };

    const handleExportCSV = () => {
        const rows = filteredRevenueData.map(d => [d.month, d.year, d.revenue, d.orders, error ? 'Illustrative sample' : 'Live analysis']);
        downloadCsv(rows, ['month', 'year', 'revenue_brl', 'orders', 'data_source'], 'as-intelligence-selected-period.csv');
    };

    const formatCurrency = (value) => {
        if (value >= 1000000) {
            return `R$${(value / 1000000).toFixed(2)}M`;
        }
        if (value >= 1000) {
            return `R$${(value / 1000).toFixed(1)}K`;
        }
        return `R$${value.toFixed(2)}`;
    };

    // Calculate filtered KPIs based on year
    const getFilteredKPIs = () => {
        if (!kpis) return null;
        const totalRevenue = filteredRevenueData.reduce((sum, d) => sum + d.revenue, 0);
        const totalOrders = filteredRevenueData.reduce((sum, d) => sum + d.orders, 0);
        
        return {
            ...kpis,
            total_revenue: totalRevenue,
            total_orders: totalOrders,
            avg_order_value: totalOrders > 0 ? totalRevenue / totalOrders : 0,
        };
    };

    const displayKpis = getFilteredKPIs();

    const dashboardSummary = displayKpis;

    return (
        <div className="page-container">
            {error && (
                <div className="mb-4 rounded-md border border-border bg-muted px-4 py-3 text-muted-foreground">
                    <p className="font-semibold">{error}</p>
                    <p className="text-sm">You can still explore the charts and download the data. Sample figures demonstrate the interface and should not be used as business findings.</p>
                </div>
            )}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                        <p className="section-label mb-2">Olist Dataset Analytics</p>
                        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                        <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
                            Use the period controls to compare windows, then drill into a state or product group when a chart points to a question.
                        </p>
                    </div>
                    <Button 
                        variant="outline" 
                        onClick={handleExportCSV}
                        className="gap-2"
                        data-testid="export-csv-btn"
                    >
                        <DownloadSimple size={18} />
                        Export selected period
                    </Button>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap gap-4 mb-8 p-4 border border-border rounded-md bg-card" data-testid="filters-container">
                    <div className="flex items-center gap-2">
                        <Funnel size={18} className="text-muted-foreground" />
                        <span className="text-sm font-medium">Filters:</span>
                    </div>
                    <Select value={String(normalizedStartIndex)} onValueChange={(value) => setStartIndex(Number(value)) || setEndIndex(current => Math.max(current, Number(value)))}>
                        <SelectTrigger aria-label="Start period" className="w-full sm:w-[170px]" data-testid="filter-start-period">
                            <SelectValue placeholder="Start period" />
                        </SelectTrigger>
                        <SelectContent>
                            {revenueData.map((item, index) => (
                                <SelectItem key={`start-${item.month}-${item.year}`} value={String(index)}>
                                    {formatPeriodLabel(item)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select value={String(normalizedEndIndex)} onValueChange={(value) => setEndIndex(Number(value)) || setStartIndex(current => Math.min(current, Number(value)))}>
                        <SelectTrigger aria-label="End period" className="w-full sm:w-[170px]" data-testid="filter-end-period">
                            <SelectValue placeholder="End period" />
                        </SelectTrigger>
                        <SelectContent>
                            {revenueData.map((item, index) => (
                                <SelectItem key={`end-${item.month}-${item.year}`} value={String(index)}>
                                    {formatPeriodLabel(item)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select value={comparisonMode} onValueChange={setComparisonMode}>
                        <SelectTrigger aria-label="Comparison mode" className="w-full sm:w-[180px]" data-testid="filter-comparison-mode">
                            <SelectValue placeholder="Comparison" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="previous-window">Previous window</SelectItem>
                            <SelectItem value="none">No comparison</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={state} onValueChange={(value) => setState(normalizeStateValue(value))}>
                        <SelectTrigger aria-label="Geographic chart state" className="w-full sm:w-[180px]" data-testid="filter-state">
                            <SelectValue placeholder="State" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All States</SelectItem>
                            {stateOptions.map(([code, name]) => (
                                <SelectItem key={code} value={code}>
                                    {name} ({code})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {(normalizedStartIndex !== DEFAULT_START_INDEX || normalizedEndIndex !== DEFAULT_END_INDEX || state !== 'all' || comparisonMode !== 'previous-window') && (
                        <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => { setStartIndex(DEFAULT_START_INDEX); setEndIndex(DEFAULT_END_INDEX); setState('all'); setComparisonMode('previous-window'); }}
                            className="text-muted-foreground"
                        >
                            Clear Filters
                        </Button>
                    )}
                </div>

                {/* Decision Callout */}
                <div className="mb-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="p-4 bg-primary/5 border border-primary/20 rounded-md lg:col-span-2">
                        <p className="text-sm text-primary font-medium mb-1">
                            Period selected: {formatPeriodLabel(revenueData[normalizedStartIndex])} to {formatPeriodLabel(revenueData[normalizedEndIndex])}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {state !== 'all'
                                ? `Geographic chart: ${selectedStateSummary?.state_name || normalizeStateCode(state)} across all dates. Revenue and orders above use the selected period across all states.`
                                : hasComparison
                                ? `Compared with the previous ${comparisonRevenueData.length} periods, revenue is ${revenueChange >= 0 ? 'up' : 'down'} ${Math.abs(revenueChange || 0).toFixed(2)}% and orders are ${ordersChange >= 0 ? 'up' : 'down'} ${Math.abs(ordersChange || 0).toFixed(2)}%.`
                                : 'Choose a later or shorter period to compare equal-length windows. Other breakdowns cover the full dataset.'}
                        </p>
                    </div>
                    <div className="p-4 bg-card border border-border rounded-md">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Drill down quickly</p>
                        <div className="flex flex-wrap gap-2">
                            {stateOptions.slice(0, 4).map(([code, name]) => (
                                <Button key={code} variant="outline" size="sm" onClick={() => setState(code)}>
                                    {name}
                                </Button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                    <KPICard
                        title="Total Revenue"
                        value={dashboardSummary ? formatCurrency(dashboardSummary.total_revenue) : '-'}
                        change={revenueChange}
                        icon={CurrencyDollar}
                        loading={loading}
                    />
                    <KPICard
                        title="Total Orders"
                        value={dashboardSummary ? dashboardSummary.total_orders.toLocaleString() : '-'}
                        change={ordersChange}
                        icon={ShoppingCart}
                        loading={loading}
                    />
                    <KPICard
                        title="Customers · all dates"
                        value={dashboardSummary ? dashboardSummary.total_customers.toLocaleString() : '-'}
                        icon={Users}
                        loading={loading}
                    />
                    <KPICard
                        title="Review · all dates"
                        value={dashboardSummary ? dashboardSummary.avg_review_score.toFixed(2) : '-'}
                        icon={Star}
                        loading={loading}
                    />
                    <KPICard
                        title="Sellers · all dates"
                        value={dashboardSummary ? dashboardSummary.total_sellers.toLocaleString() : '-'}
                        icon={Storefront}
                        loading={loading}
                    />
                </div>

                {/* Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    {/* Revenue Over Time */}
                    <div className="border border-border rounded-md p-6 bg-card" data-testid="chart-revenue">
                        <h3 className="font-semibold mb-1">Revenue over selected period</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            Monthly revenue in the selected window. Use this chart to decide whether volume is growing, flattening, or reversing.
                            {filteredRevenueData.length > 0 && (
                                <span className="ml-2 text-primary font-mono">
                                    Total: R$ {currentRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </span>
                            )}
                        </p>
                        {loading ? (
                            <Skeleton className="h-[300px] w-full" />
                        ) : (
                            <ResponsiveContainer width="100%" height={300}>
                                <AreaChart data={revenueChartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                    <defs>
                                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={colors.primary} stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor={colors.primary} stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
                                    <XAxis 
                                        dataKey="period"
                                        stroke={colors.text} 
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        minTickGap={16}
                                    />
                                    <YAxis 
                                        stroke={colors.text} 
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => `R$${(value/1000).toFixed(0)}K`}
                                    />
                                    <Tooltip content={<RevenueTooltip />} />
                                    <Area 
                                        type="monotoneX"
                                        dataKey="revenue" 
                                        name="Revenue"
                                        stroke={colors.primary} 
                                        strokeWidth={2}
                                        fill="url(#revenueGradient)"
                                        dot={false}
                                        activeDot={{ r: 4 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    {/* Top Categories */}
                    <div className="border border-border rounded-md p-6 bg-card" data-testid="chart-products">
                        <h3 className="font-semibold mb-1">Top Product Categories</h3>
                        <p className="text-sm text-muted-foreground mb-4">All dates and states. Best performing categories by order count. Use this chart to decide where inventory and promotion effort should stay focused.</p>
                        {loading ? (
                            <Skeleton className="h-[300px] w-full" />
                        ) : (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={productsData.slice(0, 6)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} horizontal={false} />
                                    <XAxis 
                                        type="number" 
                                        stroke={colors.text} 
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => value.toLocaleString()}
                                    />
                                    <YAxis 
                                        type="category" 
                                        dataKey="category" 
                                        stroke={colors.text} 
                                        fontSize={10}
                                        tickLine={false}
                                        axisLine={false}
                                        width={100}
                                        tickFormatter={(value) => value.replace(/_/g, ' ')}
                                    />
                                    <Tooltip content={<ProductTooltip />} />
                                    <Bar 
                                        dataKey="sales" 
                                        name="Orders"
                                        fill={colors.primary} 
                                        radius={[0, 4, 4, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    {/* Sales by State */}
                    <div className="border border-border rounded-md p-6 bg-card" data-testid="chart-states">
                        <h3 className="font-semibold mb-1">Sales by State</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            Revenue distribution {state !== 'all' ? `- ${statesData.find(s => s.state === state)?.state_name}` : 'across Brazilian states'}. Select a state above or click the quick drill-down buttons.
                        </p>
                        {loading ? (
                            <Skeleton className="h-[300px] w-full" />
                        ) : (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={filteredStatesData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
                                    <XAxis 
                                        dataKey="state" 
                                        stroke={colors.text} 
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis 
                                        stroke={colors.text} 
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => `R$${(value/1000000).toFixed(1)}M`}
                                    />
                                    <Tooltip content={<StateTooltip />} />
                                    <Bar 
                                        dataKey="revenue" 
                                        name="Revenue"
                                        fill={colors.secondary} 
                                        radius={[4, 4, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    {/* Customer Segmentation */}
                    <div className="border border-border rounded-md p-6 bg-card" data-testid="chart-segments">
                        <h3 className="font-semibold mb-1">Customer Segmentation (RFM)</h3>
                        <p className="text-sm text-muted-foreground mb-4">Distribution by customer value tier. This shows where retention work should start.</p>
                        {loading ? (
                            <Skeleton className="h-[300px] w-full" />
                        ) : (
                            <div className="flex items-center">
                                <ResponsiveContainer width="55%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={segmentsData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={50}
                                            outerRadius={90}
                                            paddingAngle={2}
                                            dataKey="percentage"
                                            nameKey="segment"
                                        >
                                            {segmentsData.map((entry, index) => (
                                                <Cell 
                                                    key={`cell-${index}`} 
                                                    fill={PIE_COLORS[index % PIE_COLORS.length]} 
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip 
                                            formatter={(value, name) => [`${value}%`, name]}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="w-[45%] space-y-2">
                                    {segmentsData.map((segment, index) => (
                                        <div key={segment.segment} className="flex items-center gap-2">
                                            <div 
                                                className="w-2.5 h-2.5 rounded-sm flex-shrink-0" 
                                                style={{ backgroundColor: PIE_COLORS[index] }}
                                            />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-[10px] text-muted-foreground truncate">{segment.segment}</p>
                                                <p className="text-xs font-medium font-mono">{segment.percentage}%</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Payment Methods */}
                <div className="border border-border rounded-md p-6 bg-card" data-testid="chart-payments">
                    <h3 className="font-semibold mb-1">Payment Methods</h3>
                    <p className="text-sm text-muted-foreground mb-4">Distribution of payment types used by customers. This helps decide whether checkout changes are worth testing.</p>
                    {loading ? (
                        <Skeleton className="h-[100px] w-full" />
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {paymentsData.map((payment, index) => (
                                <div key={payment.payment_type} className="p-4 border border-border rounded-md bg-background">
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                                        {payment.payment_type.replace(/_/g, ' ')}
                                    </p>
                                    <p className="text-2xl font-bold font-mono text-primary">{payment.percentage}%</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {payment.count.toLocaleString()} orders
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        R$ {(payment.total_value / 1000000).toFixed(2)}M
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Performer Callouts */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
                    <div className="border border-border rounded-md p-5 bg-card">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Top product</p>
                        <p className="font-semibold mb-1">{productsData[0]?.category?.replace(/_/g, ' ') || 'N/A'}</p>
                        <p className="text-sm text-muted-foreground">Use this as the anchor category for inventory and bundle planning.</p>
                    </div>
                    <div className="border border-border rounded-md p-5 bg-card">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Strongest state</p>
                        <p className="font-semibold mb-1">{statesData[0]?.state_name || 'N/A'}</p>
                        <p className="text-sm text-muted-foreground">This market should be protected before expansion is pushed elsewhere.</p>
                    </div>
                    <div className="border border-border rounded-md p-5 bg-card">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Decision prompt</p>
                        <p className="font-semibold mb-1">What should be changed next?</p>
                        <p className="text-sm text-muted-foreground">Retention, seasonal planning, or regional concentration are the most useful next questions.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
