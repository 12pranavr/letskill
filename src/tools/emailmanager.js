import imaplib
import smtplib
import email
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def emailManager(action, username, password, imap_server, smtp_server, recipient=None, subject=None, body=None, mailbox='inbox', search_criteria='UNSEEN'):
    """
    Manages email operations: reading from an IMAP server and sending via an SMTP server.

    Args:
        action (str): The operation to perform. 'read' or 'send'.
        username (str): The email account username.
        password (str): The email account password (preferably an App Password).
        imap_server (str): The IMAP server address (e.g., 'imap.gmail.com').
        smtp_server (str): The SMTP server address (e.g., 'smtp.gmail.com').
        recipient (str, optional): The recipient's email address for sending. Defaults to None.
        subject (str, optional): The email subject for sending. Defaults to None.
        body (str, optional): The email body for sending. Defaults to None.
        mailbox (str, optional): The mailbox to read from (e.g., 'inbox'). Defaults to 'inbox'.
        search_criteria (str, optional): The criteria for searching emails (e.g., 'UNSEEN'). Defaults to 'UNSEEN'.

    Returns:
        list or str: A list of email subjects if reading, or a success/error message string.
    """
    if action == 'read':
        try:
            mail = imaplib.IMAP4_SSL(imap_server)
            mail.login(username, password)
            mail.select(mailbox)
            _, selected_mails = mail.search(None, search_criteria)
            email_subjects = []
            for num in selected_mails[0].split():
                _, data = mail.fetch(num, '(RFC822)')
                _, bytes_data = data[0]
                email_message = email.message_from_bytes(bytes_data)
                subject = email_message["subject"]
                email_subjects.append(subject)
            mail.logout()
            return email_subjects if email_subjects else 'No new emails found.'
        except Exception as e:
            return f'Error reading email: {str(e)}'

    elif action == 'send':
        if not all([recipient, subject, body]):
            return 'Error: Recipient, subject, and body are required for sending email.'
        try:
            msg = MIMEMultipart()
            msg['From'] = username
            msg['To'] = recipient
            msg['Subject'] = subject
            msg.attach(MIMEText(body, 'plain'))
            
            server = smtplib.SMTP_SSL(smtp_server, 465)
            server.login(username, password)
            server.sendmail(username, recipient, msg.as_string())
            server.quit()
            return f'Email sent successfully to {recipient}.'
        except Exception as e:
            return f'Error sending email: {str(e)}'

    else:
        return 'Invalid action. Please use \'read\' or \'send\'.'