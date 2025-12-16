#!/bin/bash

# Performance Analysis Script
# Runs all performance analysis tools and generates a report

echo "🔍 Starting Performance Analysis..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Create reports directory
mkdir -p tools/reports
REPORT_FILE="tools/reports/performance-analysis-$(date +%Y%m%d-%H%M%S).txt"

echo "📊 Performance Analysis Report" > "$REPORT_FILE"
echo "Generated: $(date)" >> "$REPORT_FILE"
echo "=================================" >> "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# 1. Bundle Size Check
echo -e "${YELLOW}1. Checking bundle size...${NC}"
if npm run check:bundle >> "$REPORT_FILE" 2>&1; then
    echo -e "${GREEN}✅ Bundle size check passed${NC}"
else
    echo -e "${RED}❌ Bundle size check failed${NC}"
fi
echo "" >> "$REPORT_FILE"

# 2. Unused Dependencies
echo -e "${YELLOW}2. Checking for unused dependencies...${NC}"
if npm run unused:knip >> "$REPORT_FILE" 2>&1; then
    echo -e "${GREEN}✅ Unused dependency check completed${NC}"
else
    echo -e "${YELLOW}⚠️  Unused dependency check completed (warnings may exist)${NC}"
fi
echo "" >> "$REPORT_FILE"

# 3. Duplicate Code
echo -e "${YELLOW}3. Checking for duplicate code...${NC}"
if npm run dup:jscpd >> "$REPORT_FILE" 2>&1; then
    echo -e "${GREEN}✅ Duplicate code check completed${NC}"
else
    echo -e "${YELLOW}⚠️  Duplicate code check completed (duplicates may exist)${NC}"
fi
echo "" >> "$REPORT_FILE"

# 4. Source Lines of Code
echo -e "${YELLOW}4. Counting source lines of code...${NC}"
npm run sloc >> "$REPORT_FILE" 2>&1
echo -e "${GREEN}✅ SLOC count completed${NC}"
echo "" >> "$REPORT_FILE"

# Summary
echo "" >> "$REPORT_FILE"
echo "=================================" >> "$REPORT_FILE"
echo "Analysis complete!" >> "$REPORT_FILE"
echo "Report saved to: $REPORT_FILE" >> "$REPORT_FILE"

echo ""
echo -e "${GREEN}✅ Performance analysis complete!${NC}"
echo -e "Report saved to: ${YELLOW}$REPORT_FILE${NC}"
echo ""
echo "Next steps:"
echo "1. Review the report for issues"
echo "2. Address bundle size warnings"
echo "3. Remove unused dependencies"
echo "4. Refactor duplicate code"

