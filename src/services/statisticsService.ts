import { collection, query, getDocs, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import { getCurrentEmbassy } from '../config/embassies';

export interface VisitorStats {
  totalVisitors: number;
  activeVisitors: number;
  completedVisits: number;
  averageStayTime: number; // in minutes
  visitsByReason: { [key: string]: number };
  visitsByReasonWithAvgTime: { 
    reason: string; 
    count: number; 
    avgStayTime: number;
  }[];
  todayVisitors: number;
  thisWeekVisitors: number;
  thisMonthVisitors: number;
}

// Calculate time difference in minutes
const getStayTimeInMinutes = (entry: any, exit: any): number => {
  if (!entry || !exit) return 0;
  const entryTime = entry.toDate ? entry.toDate() : new Date(entry);
  const exitTime = exit.toDate ? exit.toDate() : new Date(exit);
  return Math.round((exitTime.getTime() - entryTime.getTime()) / 60000);
};

// Get visitor statistics
export const getVisitorStatistics = async (): Promise<{ success: boolean; stats?: VisitorStats; error?: string }> => {
  try {
    const embassyCode = getCurrentEmbassy();
    const visitorsRef = collection(db, 'visitors');
    const q = query(visitorsRef, where('embassyCode', '==', embassyCode), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const visitors = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Calculate stats
    const totalVisitors = visitors.length;
    const activeVisitors = visitors.filter((v: any) => !v.exitTime).length;
    const completedVisits = visitors.filter((v: any) => v.exitTime).length;

    // Calculate average stay time
    const completedWithTime = visitors.filter((v: any) => v.exitTime && v.timestamp);
    const totalStayTime = completedWithTime.reduce((sum: number, v: any) => {
      return sum + getStayTimeInMinutes(v.timestamp, v.exitTime);
    }, 0);
    const averageStayTime = completedWithTime.length > 0 
      ? Math.round(totalStayTime / completedWithTime.length) 
      : 0;

    // Count visits by reason
    const visitsByReason: { [key: string]: number } = {};
    visitors.forEach((v: any) => {
      const reason = v.reasonForVisit || 'Unknown';
      visitsByReason[reason] = (visitsByReason[reason] || 0) + 1;
    });

    // Calculate average stay time by reason
    const reasonStats: { [key: string]: { count: number; totalTime: number } } = {};
    completedWithTime.forEach((v: any) => {
      const reason = v.reasonForVisit || 'Unknown';
      const stayTime = getStayTimeInMinutes(v.timestamp, v.exitTime);
      
      if (!reasonStats[reason]) {
        reasonStats[reason] = { count: 0, totalTime: 0 };
      }
      reasonStats[reason].count++;
      reasonStats[reason].totalTime += stayTime;
    });

    const visitsByReasonWithAvgTime = Object.entries(reasonStats).map(([reason, data]) => ({
      reason,
      count: data.count,
      avgStayTime: Math.round(data.totalTime / data.count)
    })).sort((a, b) => b.count - a.count);

    // Time-based stats
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const todayVisitors = visitors.filter((v: any) => {
      const timestamp = v.timestamp?.toDate ? v.timestamp.toDate() : new Date(v.timestamp);
      return timestamp >= todayStart;
    }).length;

    const thisWeekVisitors = visitors.filter((v: any) => {
      const timestamp = v.timestamp?.toDate ? v.timestamp.toDate() : new Date(v.timestamp);
      return timestamp >= weekStart;
    }).length;

    const thisMonthVisitors = visitors.filter((v: any) => {
      const timestamp = v.timestamp?.toDate ? v.timestamp.toDate() : new Date(v.timestamp);
      return timestamp >= monthStart;
    }).length;

    const stats: VisitorStats = {
      totalVisitors,
      activeVisitors,
      completedVisits,
      averageStayTime,
      visitsByReason,
      visitsByReasonWithAvgTime,
      todayVisitors,
      thisWeekVisitors,
      thisMonthVisitors
    };

    return { success: true, stats };
  } catch (error: any) {
    console.error('Error fetching statistics:', error);
    return { success: false, error: error?.message || 'Failed to fetch statistics' };
  }
};
