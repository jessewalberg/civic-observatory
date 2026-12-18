// ═══════════════════════════════════════════════════════════════
// EMAIL TEMPLATES - HTML templates for alert emails
// ═══════════════════════════════════════════════════════════════
// Base styles shared across all emails
export const baseStyles = `
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    line-height: 1.6;
    color: #1a1a1a;
    background-color: #f5f5f5;
    margin: 0;
    padding: 0;
  }
  .container {
    max-width: 600px;
    margin: 0 auto;
    background-color: #ffffff;
  }
  .header {
    background-color: #0a0a0b;
    padding: 24px 32px;
    text-align: center;
  }
  .header h1 {
    color: #ffffff;
    margin: 0;
    font-size: 24px;
    font-weight: 700;
  }
  .header .accent {
    color: #FF6B4A;
  }
  .content {
    padding: 32px;
  }
  .meeting-card {
    background-color: #f8f9fa;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 16px;
    border-left: 4px solid #FF6B4A;
  }
  .meeting-title {
    font-size: 18px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 8px 0;
  }
  .meeting-meta {
    font-size: 14px;
    color: #666;
    margin-bottom: 12px;
  }
  .meeting-summary {
    font-size: 15px;
    color: #333;
    margin-bottom: 16px;
  }
  .topics {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 16px;
  }
  .topic-tag {
    background-color: #e9ecef;
    color: #495057;
    padding: 4px 12px;
    border-radius: 16px;
    font-size: 12px;
    font-weight: 500;
  }
  .matched-tag {
    background-color: #FF6B4A;
    color: #ffffff;
  }
  .decision {
    background-color: #ffffff;
    border: 1px solid #e9ecef;
    border-radius: 6px;
    padding: 12px;
    margin-bottom: 8px;
  }
  .decision-title {
    font-weight: 600;
    color: #1a1a1a;
    margin-bottom: 4px;
  }
  .decision-desc {
    font-size: 14px;
    color: #666;
  }
  .vote-result {
    font-size: 12px;
    color: #28a745;
    font-weight: 500;
    margin-top: 4px;
  }
  .vote-result.failed {
    color: #dc3545;
  }
  .btn {
    display: inline-block;
    background-color: #FF6B4A;
    color: #ffffff !important;
    padding: 12px 24px;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 600;
    font-size: 14px;
  }
  .btn-outline {
    background-color: transparent;
    border: 1px solid #dee2e6;
    color: #495057 !important;
  }
  .footer {
    background-color: #f8f9fa;
    padding: 24px 32px;
    text-align: center;
    border-top: 1px solid #e9ecef;
  }
  .footer p {
    font-size: 13px;
    color: #6c757d;
    margin: 0 0 8px 0;
  }
  .footer a {
    color: #6c757d;
    text-decoration: underline;
  }
  .divider {
    height: 1px;
    background-color: #e9ecef;
    margin: 24px 0;
  }
  .section-title {
    font-size: 14px;
    font-weight: 600;
    color: #6c757d;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 16px;
  }
`;
