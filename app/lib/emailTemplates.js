// ইনপুট থেকে ক্ষতিকর HTML ট্যাগ সরানোর জন্য একটি সিম্পল হেল্পার ফাংশন
const sanitize = (text) =>
  text ? String(text).replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';

export const contactSubmissionEmailTemplate = (data = {}) => {
  return `
        <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
            <div style="max-width: 650px; margin: 0 auto; background-color: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                
                <!-- Header -->
                <div style="border-bottom: 2px solid #eaeaea; padding-bottom: 15px; margin-bottom: 20px;">
                    <span style="background-color: #e3f2fd; color: #0d47a1; padding: 5px 10px; font-size: 12px; font-weight: bold; border-radius: 4px;">
                        ${sanitize(data.reference) || 'NEW SUBMISSION'}
                    </span>
                    <h2 style="color: #333333; margin: 10px 0 5px 0;">
                        ${sanitize(data.request_subtype) || sanitize(data.topic) || 'New Contact Request'}
                    </h2>
                </div>

                <!-- Submission Message Box -->
                ${
                  data.message
                    ? `
                <div style="background-color: #fcf8e3; border-left: 4px solid #f0ad4e; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
                    <p style="font-size: 12px; font-weight: bold; color: #8a6d3b; margin: 0 0 5px 0; text-transform: uppercase;">Submission Message</p>
                    <p style="color: #333333; font-size: 14px; margin: 0; white-space: pre-line;">${sanitize(data.message)}</p>
                </div>
                `
                    : ''
                }

                <!-- Contact & Request Details -->
                <h3 style="color: #444444; font-size: 16px; border-bottom: 1px solid #eee; padding-bottom: 8px; margin-bottom: 15px;">Contact & Request Details</h3>
                
                <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #555555;">
                    <tr>
                        <td style="padding: 8px 0; width: 40%;"><strong>Name:</strong></td>
                        <td style="padding: 8px 0; width: 60%;">${sanitize(data.name) || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0;"><strong>Email:</strong></td>
                        <td style="padding: 8px 0;"><a href="mailto:${sanitize(data.email)}" style="color: #007bff; text-decoration: none;">${sanitize(data.email) || 'N/A'}</a></td>
                    </tr>
                    ${
                      data.phone
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Phone:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.phone)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.organization
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Organization:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.organization)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.related_name
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>${data.topic === 'Book Availability Request' ? 'Requested Book' : 'Related Business/Bank'}:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.related_name)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.related_url
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Related URL:</strong></td>
                        <td style="padding: 8px 0;"><a href="${sanitize(data.related_url)}" target="_blank" style="color: #007bff;">${sanitize(data.related_url)}</a></td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.preferred_date
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Preferred Date:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.preferred_date)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.location
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Location:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.location)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.audience
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Audience:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.audience)}</td>
                    </tr>`
                        : ''
                    }
                    <tr>
                        <td style="padding: 8px 0;"><strong>Preferred Response:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.response_method) || 'Email'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0;"><strong>Received At:</strong></td>
                        <td style="padding: 8px 0;">${sanitize(data.created_at)}</td>
                    </tr>
                </table>

                <!-- Attachment Section (যদি অ্যাটাচমেন্ট থাকে) -->
                ${
                  data.attachmentKey
                    ? `
                <div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #eee;">
                    <p style="font-size: 14px; margin-bottom: 8px;"><strong>Attachment:</strong></p>
                    <a href="${sanitize(data.attachmentKey)}" target="_blank" style="background-color: #007bff; color: #ffffff; padding: 8px 15px; text-decoration: none; border-radius: 4px; display: inline-block; font-size: 13px; font-weight: bold;">
                        Download ${sanitize(data.attachmentName) || 'File'}
                    </a>
                </div>
                `
                    : ''
                }

            </div>
        </div>
    `;
};

const getStatusBadgeStyle = (status = '') => {
  const currentStatus = status.trim().toLowerCase();
  switch (currentStatus) {
    case 'new':
      return 'background-color: #e3f2fd; color: #0d47a1; border: 1px solid #bbdefb;';
    case 'reviewing':
      return 'background-color: #fff3cd; color: #856404; border: 1px solid #ffeeba;';
    case 'responded':
      return 'background-color: #d4edda; color: #155724; border: 1px solid #c3e6cb;';
    case 'closed':
      return 'background-color: #e2e3e5; color: #383d41; border: 1px solid #d6d8db;';
    default:
      return 'background-color: #f8f9fa; color: #212529; border: 1px solid #dae0e5;';
  }
};

export const statusUpdateEmailTemplate = (data = {}) => {
  const name = sanitize(data.name) || 'Valued Customer';
  const reference = sanitize(data.reference) || 'N/A';
  const status = sanitize(data.status) || 'New';
  const requestTitle =
    sanitize(data.request_subtype) || sanitize(data.topic) || 'Contact Request';
  const notes = sanitize(data.notes);

  return `
    <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.08);">
        
        <!-- Header -->
        <div style="border-bottom: 2px solid #eaeaea; padding-bottom: 15px; margin-bottom: 20px;">
          <h2 style="color: #333333; margin: 0 0 5px 0;">Request Status Update</h2>
          <p style="color: #777777; font-size: 13px; margin: 0;">Reference ID: <strong>${reference}</strong></p>
        </div>

        <!-- Greeting -->
        <p style="color: #444444; font-size: 15px; line-height: 1.5;">
          Hello <strong>${name}</strong>,
        </p>
        <p style="color: #555555; font-size: 14px; line-height: 1.5;">
          The status of your request regarding <strong>"${requestTitle}"</strong> has been updated.
        </p>

        <!-- Status Card -->
        <div style="background-color: #f9f9f9; padding: 15px; border-radius: 6px; margin: 20px 0; text-align: center;">
          <span style="font-size: 12px; color: #666666; text-transform: uppercase; display: block; margin-bottom: 6px; font-weight: bold;">Current Status</span>
          <span style="display: inline-block; padding: 6px 18px; font-size: 14px; font-weight: bold; border-radius: 20px; ${getStatusBadgeStyle(status)}">
            ${status}
          </span>
        </div>

        <!-- Admin Notes Section -->
        ${
          notes
            ? `
        <div style="background-color: #eef7ff; border-left: 4px solid #007bff; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
          <p style="font-size: 12px; font-weight: bold; color: #004085; margin: 0 0 5px 0; text-transform: uppercase;">Note from Support Team</p>
          <p style="color: #333333; font-size: 14px; margin: 0; white-space: pre-line;">${notes}</p>
        </div>
        `
            : ''
        }

        <p style="color: #666666; font-size: 13px; line-height: 1.5; margin-top: 25px;">
          If you have any further questions, feel free to reply directly to this email.
        </p>

        <!-- Footer -->
        <div style="border-top: 1px solid #eeeeee; padding-top: 15px; margin-top: 25px; text-align: center;">
          <p style="color: #999999; font-size: 12px; margin: 0;">Thank you for contacting us.</p>
        </div>

      </div>
    </div>
  `;
};

export const baisHoraahQuestionEmailTemplate = (data = {}) => {
  return `
        <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
            <div style="max-width: 650px; margin: 0 auto; background-color: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                
                <!-- Header -->
                <div style="border-bottom: 2px solid #c69b46; padding-bottom: 15px; margin-bottom: 20px;">
                    <span style="background-color: #fff8e1; color: #8f6b1e; border: 1px solid #ffe0b2; padding: 5px 12px; font-size: 12px; font-weight: bold; border-radius: 4px; display: inline-block;">
                        ${sanitize(data.reference) || 'NEW QUESTION'}
                    </span>
                    <h2 style="color: #102a43; margin: 12px 0 5px 0; font-size: 20px;">
                        New Bais Horaah Question: ${sanitize(data.topic) || 'General Question'}
                    </h2>
                    <p style="color: #627d98; font-size: 13px; margin: 0;">
                        Submitted to Kav Haribis Bais Horaah Inbox
                    </p>
                </div>

                <!-- Question Details Box -->
                ${
                  data.question
                    ? `
                <div style="background-color: #f8fafc; border-left: 4px solid #102a43; padding: 16px; margin-bottom: 22px; border-radius: 4px;">
                    <p style="font-size: 11px; font-weight: bold; color: #486581; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">Question Details</p>
                    <p style="color: #102a43; font-size: 14px; margin: 0; line-height: 1.6; white-space: pre-line;">${sanitize(data.question)}</p>
                </div>
                `
                    : ''
                }

                <!-- Submitter Details -->
                <h3 style="color: #334e68; font-size: 15px; border-bottom: 1px solid #e4e7eb; padding-bottom: 8px; margin-bottom: 15px;">Submitter Information</h3>
                
                <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #486581;">
                    <tr>
                        <td style="padding: 8px 0; width: 40%;"><strong>Full Name:</strong></td>
                        <td style="padding: 8px 0; width: 60%; color: #102a43;">${sanitize(data.name) || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0;"><strong>Email Address:</strong></td>
                        <td style="padding: 8px 0;"><a href="mailto:${sanitize(data.email)}" style="color: #007bff; text-decoration: none;">${sanitize(data.email) || 'N/A'}</a></td>
                    </tr>
                    ${
                      data.phone
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Phone Number:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.phone)}</td>
                    </tr>`
                        : ''
                    }
                    <tr>
                        <td style="padding: 8px 0;"><strong>Question Category:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;"><strong>${sanitize(data.topic) || 'Other'}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0;"><strong>Received At:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.created_at)}</td>
                    </tr>
                </table>

                <!-- Footer Note -->
                <div style="border-top: 1px solid #e4e7eb; padding-top: 15px; margin-top: 25px; text-align: center;">
                    <p style="color: #829ab1; font-size: 12px; margin: 0;">
                        This email was automatically generated by Kav Haribis Bais Horaah Question System.
                    </p>
                </div>

            </div>
        </div>
    `;
};

export const certificationApplicationEmailTemplate = (data = {}) => {
  return `
        <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
            <div style="max-width: 650px; margin: 0 auto; background-color: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                
                <!-- Header -->
                <div style="border-bottom: 2px solid #2b6cb0; padding-bottom: 15px; margin-bottom: 20px;">
                    <span style="background-color: #ebf8ff; color: #2b6cb0; border: 1px solid #bee3f8; padding: 5px 12px; font-size: 12px; font-weight: bold; border-radius: 4px; display: inline-block;">
                        ${sanitize(data.reference) || 'NEW APPLICATION'}
                    </span>
                    <h2 style="color: #102a43; margin: 12px 0 5px 0; font-size: 20px;">
                        New Investment Certification Application
                    </h2>
                    <p style="color: #627d98; font-size: 13px; margin: 0;">
                        Company: <strong>${sanitize(data.company_name) || 'N/A'}</strong>
                    </p>
                </div>

                <!-- Structure Details Box -->
                ${
                  data.structure_details
                    ? `
                <div style="background-color: #f8fafc; border-left: 4px solid #2b6cb0; padding: 16px; margin-bottom: 22px; border-radius: 4px;">
                    <p style="font-size: 11px; font-weight: bold; color: #2b6cb0; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">Investment Structure Details</p>
                    <p style="color: #102a43; font-size: 14px; margin: 0; line-height: 1.6; white-space: pre-line;">${sanitize(data.structure_details)}</p>
                </div>
                `
                    : ''
                }

                <!-- Company & Applicant Information -->
                <h3 style="color: #334e68; font-size: 15px; border-bottom: 1px solid #e4e7eb; padding-bottom: 8px; margin-bottom: 15px;">Applicant & Investment Information</h3>
                
                <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #486581;">
                    <tr>
                        <td style="padding: 8px 0; width: 40%;"><strong>Company Name:</strong></td>
                        <td style="padding: 8px 0; width: 60%; color: #102a43;"><strong>${sanitize(data.company_name) || 'N/A'}</strong></td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0;"><strong>Contact Name:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.contact_name) || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0;"><strong>Email Address:</strong></td>
                        <td style="padding: 8px 0;"><a href="mailto:${sanitize(data.email)}" style="color: #007bff; text-decoration: none;">${sanitize(data.email) || 'N/A'}</a></td>
                    </tr>
                    ${
                      data.phone
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Phone Number:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.phone)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.website
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Website:</strong></td>
                        <td style="padding: 8px 0;"><a href="${sanitize(data.website)}" target="_blank" style="color: #007bff;">${sanitize(data.website)}</a></td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.investment_type
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Investment Type:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.investment_type)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.offering_name
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Offering Name:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.offering_name)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.minimum_investment
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Minimum Investment:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.minimum_investment)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.investor_profile
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Investor Profile:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.investor_profile)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.current_heter_iska
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Current Heter Iska:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.current_heter_iska)}</td>
                    </tr>`
                        : ''
                    }
                    ${
                      data.desired_timeline
                        ? `
                    <tr>
                        <td style="padding: 8px 0;"><strong>Desired Timeline:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.desired_timeline)}</td>
                    </tr>`
                        : ''
                    }
                    <tr>
                        <td style="padding: 8px 0;"><strong>Preferred Response:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.response_method) || 'Email'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0;"><strong>Submitted At:</strong></td>
                        <td style="padding: 8px 0; color: #102a43;">${sanitize(data.created_at)}</td>
                    </tr>
                </table>

                <!-- Attachment Section -->
                ${
                  data.attachment_key
                    ? `
                <div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #eee;">
                    <p style="font-size: 14px; margin-bottom: 8px;"><strong>Supporting Document:</strong></p>
                    <span style="font-size: 13px; color: #102a43; font-weight: bold;">
                        📎 ${sanitize(data.attachment_name) || 'Attachment Uploaded'}
                    </span>
                </div>
                `
                    : ''
                }

                <!-- Footer Note -->
                <div style="border-top: 1px solid #e4e7eb; padding-top: 15px; margin-top: 25px; text-align: center;">
                    <p style="color: #829ab1; font-size: 12px; margin: 0;">
                        This email was automatically generated by Kav Haribis Investment Certification System.
                    </p>
                </div>

            </div>
        </div>
    `;
};

export const ribbisAlertEmailTemplate = (data = {}) => {
  const severity = sanitize(data.severity) || 'Important';
  const category = sanitize(data.category) || 'General Alert';
  const title = sanitize(data.title) || 'Ribbis Alert Notice';
  const alertDate = sanitize(data.alert_date) || '';
  const summary = sanitize(data.summary) || '';
  const fullDetails = sanitize(data.full_details) || '';
  const actionLabel = sanitize(data.action_label);
  const actionUrl = sanitize(data.action_url);
  const unsubscribeUrl = sanitize(data.unsubscribe_url);

  let severityBadgeStyle =
    'background-color: #ebf8ff; color: #2b6cb0; border: 1px solid #bee3f8;';
  if (severity.toLowerCase() === 'urgent') {
    severityBadgeStyle =
      'background-color: #fff5f5; color: #c53030; border: 1px solid #feb2b2;';
  } else if (severity.toLowerCase() === 'important') {
    severityBadgeStyle =
      'background-color: #fffaf0; color: #dd6b20; border: 1px solid #fbd38d;';
  } else if (severity.toLowerCase() === 'update') {
    severityBadgeStyle =
      'background-color: #f0fff4; color: #276749; border: 1px solid #9ae6b4;';
  }

  return `
    <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
        <div style="max-width: 650px; margin: 0 auto; background-color: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            
            <!-- Header -->
            <div style="border-bottom: 2px solid #b7791f; padding-bottom: 15px; margin-bottom: 20px;">
                <div style="margin-bottom: 10px;">
                    <span style="${severityBadgeStyle} padding: 4px 10px; font-size: 12px; font-weight: bold; border-radius: 4px; display: inline-block; margin-right: 6px;">
                        ${severity.toUpperCase()}
                    </span>
                    <span style="background-color: #edf2f7; color: #4a5568; padding: 4px 10px; font-size: 12px; font-weight: bold; border-radius: 4px; display: inline-block;">
                        ${category}
                    </span>
                </div>
                <h2 style="color: #1a202c; margin: 10px 0 5px 0; font-size: 22px;">
                    ${title}
                </h2>
                ${alertDate ? `<p style="color: #718096; font-size: 13px; margin: 0;">Date: ${alertDate}</p>` : ''}
            </div>

            <!-- Summary Box -->
            ${
              summary
                ? `
            <div style="background-color: #fffaf0; border-left: 4px solid #dd6b20; padding: 16px; margin-bottom: 20px; border-radius: 4px;">
                <p style="font-size: 11px; font-weight: bold; color: #9c4221; margin: 0 0 6px 0; text-transform: uppercase; letter-spacing: 0.5px;">Alert Summary</p>
                <p style="color: #2d3748; font-size: 14px; margin: 0; line-height: 1.6; white-space: pre-line;">${summary}</p>
            </div>
            `
                : ''
            }

            <!-- Details Section -->
            ${
              fullDetails
                ? `
            <div style="margin-bottom: 20px;">
                <h3 style="color: #2d3748; font-size: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 10px;">Full Details</h3>
                <p style="color: #4a5568; font-size: 14px; line-height: 1.6; margin: 0; white-space: pre-line;">${fullDetails}</p>
            </div>
            `
                : ''
            }

            <!-- Action Button -->
            ${
              actionUrl
                ? `
            <div style="margin: 25px 0 15px 0; text-align: center;">
                <a href="${actionUrl}" target="_blank" style="background-color: #b7791f; color: #ffffff; padding: 10px 22px; text-decoration: none; border-radius: 6px; display: inline-block; font-size: 14px; font-weight: bold;">
                    ${actionLabel || 'View Details'} →
                </a>
            </div>
            `
                : ''
            }

            <!-- Footer Note -->
            <div style="border-top: 1px solid #e2e8f0; padding-top: 15px; margin-top: 25px; text-align: center;">
                <p style="color: #a0aec0; font-size: 12px; margin: 0;">
                    You are receiving this email because you subscribed to Ribbis Alert updates from Kav Haribis.
                </p>
                ${unsubscribeUrl ? `<p style="color: #718096; font-size: 12px; margin: 8px 0 0 0;"><a href="${unsubscribeUrl}" style="color: #718096; text-decoration: underline;">Unsubscribe</a></p>` : ''}
            </div>

        </div>
    </div>
  `;
};

export const passwordResetEmailTemplate = (data = {}) => {
  const resetUrl = sanitize(data.resetUrl);
  const recipientName = sanitize(data.name) || 'Administrator';
  const expireMinutes = data.expireMinutes || 60;

  return `
    <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <div style="border-bottom: 2px solid #eaeaea; padding-bottom: 15px; margin-bottom: 20px; text-align: center;">
                <h2 style="color: #102a43; margin: 0 0 5px 0; font-size: 22px;">Kav Haribis</h2>
                <p style="color: #c69b46; font-size: 13px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; margin: 0;">Password Reset Request</p>
            </div>
            
            <p style="color: #333333; font-size: 15px; line-height: 1.5; margin: 0 0 15px 0;">
                Hello ${recipientName},
            </p>
            <p style="color: #555555; font-size: 14px; line-height: 1.6; margin: 0 0 25px 0;">
                We received a request to reset the password for your account. Click the button below to choose a new password:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
                <a href="${resetUrl}" style="background-color: #102a43; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-size: 14px; font-weight: bold; display: inline-block;">
                    Reset Your Password
                </a>
            </div>
            
            <div style="background-color: #f8fafc; border-left: 4px solid #cbd5e1; padding: 12px 16px; margin: 25px 0; border-radius: 4px;">
                <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin: 0;">
                    This link will expire in <strong>${expireMinutes} minutes</strong> and can only be used once.<br>
                    If you did not request a password reset, you can safely ignore this email.
                </p>
            </div>

            <p style="color: #94a3b8; font-size: 12px; line-height: 1.5; margin: 25px 0 0 0; word-break: break-all;">
                If the button above does not work, copy and paste this link into your browser:<br>
                <a href="${resetUrl}" style="color: #0284c7; text-decoration: underline;">${resetUrl}</a>
            </p>

            <div style="border-top: 1px solid #eaeaea; padding-top: 15px; margin-top: 30px; text-align: center;">
                <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                    Kav Haribis Admin Portal
                </p>
            </div>
        </div>
    </div>
  `;
};
