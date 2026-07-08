#!/bin/bash
# KES LMS - SSL Certificate Check
# Checks SSL certificate expiry and sends alert if near expiration
# Usage: ./scripts/check-ssl.sh

DOMAIN="${DOMAIN:-lms.kesshroffcollege.edu}"
WARN_DAYS=30
CRITICAL_DAYS=14

CERT_INFO=$(echo | openssl s_client -servername "$DOMAIN" -connect "$DOMAIN":443 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null || true)

if [ -z "$CERT_INFO" ]; then
    echo "[ERROR] Could not retrieve certificate for $DOMAIN"
    exit 1
fi

EXPIRY_DATE=$(echo "$CERT_INFO" | cut -d= -f2)
EXPIRY_EPOCH=$(date -d "$EXPIRY_DATE" +%s 2>/dev/null || date -j -f "%b %d %T %Y %Z" "$EXPIRY_DATE" +%s 2>/dev/null)
NOW_EPOCH=$(date +%s)
DAYS_LEFT=$(( (EXPIRY_EPOCH - NOW_EPOCH) / 86400 ))

echo "SSL Certificate Check for $DOMAIN"
echo "Expiry: $EXPIRY_DATE"
echo "Days remaining: $DAYS_LEFT"

if [ "$DAYS_LEFT" -lt "$CRITICAL_DAYS" ]; then
    echo "[CRITICAL] Certificate expires in less than $CRITICAL_DAYS days!"
    exit 2
elif [ "$DAYS_LEFT" -lt "$WARN_DAYS" ]; then
    echo "[WARNING] Certificate expires in less than $WARN_DAYS days"
    exit 1
else
    echo "[OK] Certificate is valid for $DAYS_LEFT more days"
    exit 0
fi
