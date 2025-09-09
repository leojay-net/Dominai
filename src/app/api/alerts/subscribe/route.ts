import { NextRequest, NextResponse } from 'next/server';
import { AlertService } from '@/services/alertService';
import { AlertCriteria } from '@/types/domain';

const alertService = new AlertService();

export async function POST(request: NextRequest) {
  try {
    const alertCriteria: AlertCriteria = await request.json();

    if (!alertCriteria.userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    alertService.subscribeToAlerts(alertCriteria.userId, alertCriteria);

    return NextResponse.json({
      message: 'Successfully subscribed to alerts',
      criteria: alertCriteria
    });
  } catch (error) {
    console.error('Error subscribing to alerts:', error);
    return NextResponse.json(
      { error: 'Failed to subscribe to alerts' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, criteriaIndex } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    alertService.unsubscribeFromAlerts(userId, criteriaIndex);

    return NextResponse.json({
      message: 'Successfully unsubscribed from alerts'
    });
  } catch (error) {
    console.error('Error unsubscribing from alerts:', error);
    return NextResponse.json(
      { error: 'Failed to unsubscribe from alerts' },
      { status: 500 }
    );
  }
}