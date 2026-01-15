# GitHub Actions for K6 Performance Testing

This directory contains GitHub Actions workflows for automated performance testing using k6.

## 📁 Workflows

### 1. `k6-tests.yml` - Main CI/CD Tests
**Triggers:**
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop` branches
- Manual trigger via `workflow_dispatch`

**Jobs:**
- **smoke-test**: Runs on every PR to validate basic functionality
- **load-test**: Runs on push to main or manual trigger
- **stress-test**: Manual trigger only
- **spike-test**: Manual trigger only
- **custom-test**: Manual trigger with custom VUs and duration
- **summary**: Aggregates test results

**Features:**
- ✅ Automatic test execution on PRs
- ✅ Manual test execution with parameters
- ✅ Test result artifacts (30-day retention)
- ✅ PR comments with test summary
- ✅ GitHub Actions summary

---

### 2. `k6-scheduled.yml` - Scheduled Performance Tests
**Triggers:**
- Daily at 2 AM UTC (cron schedule)
- Manual trigger via `workflow_dispatch`

**Jobs:**
- **daily-performance-test**: Comprehensive test suite

**Features:**
- ✅ Runs smoke, load, and custom tests daily
- ✅ 90-day artifact retention for trend analysis
- ✅ Automated performance monitoring
- ✅ Failure notifications

---

### 3. `k6-cloud.yml` - K6 Cloud Integration
**Triggers:**
- Manual trigger via `workflow_dispatch`

**Jobs:**
- **k6-cloud-test**: Runs tests on k6 Cloud

**Features:**
- ✅ Cloud-based load generation
- ✅ Advanced analytics via k6 Cloud
- ✅ Supports multiple scenarios
- ✅ Requires K6_CLOUD_TOKEN secret

---

## 🚀 Usage

### Running Tests Manually

#### 1. Via GitHub UI
1. Go to **Actions** tab in your repository
2. Select the workflow you want to run
3. Click **Run workflow**
4. Choose parameters (if applicable)
5. Click **Run workflow**

#### 2. Via GitHub CLI
```bash
# Run smoke test
gh workflow run k6-tests.yml -f test_type=smoke

# Run load test with custom parameters
gh workflow run k6-tests.yml -f test_type=load -f vus=50 -f duration=5m

# Run stress test
gh workflow run k6-tests.yml -f test_type=stress

# Run all tests
gh workflow run k6-tests.yml -f test_type=all

# Run scheduled tests manually
gh workflow run k6-scheduled.yml

# Run k6 cloud test
gh workflow run k6-cloud.yml -f test_scenario=load
```

---

## ⚙️ Configuration

### Required Secrets

#### For K6 Cloud Tests
Add the following secret to your repository:
1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**
3. Name: `K6_CLOUD_TOKEN`
4. Value: Your k6 Cloud token from https://app.k6.io/

### Optional Configuration

#### Environment Variables
You can configure environment-specific values in the workflows:
- API endpoints
- Test parameters
- Thresholds
- Alert recipients

#### Customizing Test Parameters

Edit the workflow files to customize:
```yaml
# Example: Customize VUs in k6-tests.yml
- name: Run load test
  run: k6 run --vus 100 --duration 10m ./src/endpointTest.js
```

---

## 📊 Viewing Results

### Test Artifacts
After each test run:
1. Go to **Actions** tab
2. Click on the workflow run
3. Scroll to **Artifacts** section
4. Download result files

### Test Summaries
- PR comments show quick metrics
- GitHub Actions summary shows overall status
- Detailed results in JSON artifacts

### K6 Cloud Dashboard
For cloud tests:
1. Visit https://app.k6.io/
2. View real-time test execution
3. Access detailed analytics and graphs

---

## 🔔 Notifications

### Current Setup
- Failures create GitHub warnings
- PR comments on load test results

### Adding Custom Notifications

#### Slack Notifications
Add to workflow:
```yaml
- name: Notify Slack
  if: failure()
  uses: slackapi/slack-github-action@v1
  with:
    webhook-url: ${{ secrets.SLACK_WEBHOOK_URL }}
    payload: |
      {
        "text": "K6 Performance Test Failed ❌"
      }
```

#### Email Notifications
Add to workflow:
```yaml
- name: Send email
  if: failure()
  uses: dawidd6/action-send-mail@v3
  with:
    server_address: smtp.gmail.com
    server_port: 465
    username: ${{ secrets.EMAIL_USERNAME }}
    password: ${{ secrets.EMAIL_PASSWORD }}
    subject: K6 Test Failed
    to: team@example.com
    from: GitHub Actions
    body: Performance test failed. Check GitHub Actions for details.
```

---

## 🎯 Best Practices

### 1. Test Frequency
- **Smoke tests**: Every PR
- **Load tests**: Every push to main
- **Stress tests**: Weekly (manual or scheduled)
- **Spike tests**: Before releases

### 2. Result Retention
- **PR tests**: 30 days (quick feedback)
- **Scheduled tests**: 90 days (trend analysis)
- **Cloud tests**: As per k6 Cloud plan

### 3. Resource Management
- Use `continue-on-error: true` for non-blocking tests
- Set appropriate timeouts
- Clean up artifacts periodically

### 4. Security
- Never commit tokens/credentials
- Use GitHub secrets for sensitive data
- Rotate tokens regularly

---

## 🔧 Troubleshooting

### Common Issues

#### k6 Installation Fails
```yaml
# Try this alternative installation method
- name: Install k6
  run: |
    curl -L https://github.com/grafana/k6/releases/download/v0.48.0/k6-v0.48.0-linux-amd64.tar.gz | tar xvz
    sudo cp k6-v0.48.0-linux-amd64/k6 /usr/local/bin/
```

#### Tests Timing Out
Increase timeout in workflow:
```yaml
- name: Run test
  timeout-minutes: 30  # Default is 360
  run: k6 run ./src/endpointTest.js
```

#### Artifact Upload Fails
Check file size and paths:
```yaml
- name: Upload results
  uses: actions/upload-artifact@v4
  with:
    name: results
    path: results-*.json
    if-no-files-found: warn
```

---

## 📈 Advanced Features

### Matrix Testing
Run tests across multiple configurations:
```yaml
jobs:
  matrix-test:
    strategy:
      matrix:
        vus: [10, 50, 100]
        duration: ['1m', '5m', '10m']
    runs-on: ubuntu-latest
    steps:
      - run: k6 run --vus ${{ matrix.vus }} --duration ${{ matrix.duration }} ./src/endpointTest.js
```

### Performance Trending
Store results in a database or monitoring system:
```yaml
- name: Send to InfluxDB
  run: |
    k6 run --out influxdb=http://your-influxdb:8086/k6 ./src/endpointTest.js
```

### Parallel Execution
Run multiple test types simultaneously:
```yaml
jobs:
  parallel-tests:
    strategy:
      matrix:
        test: [smoke, load, custom]
    runs-on: ubuntu-latest
    steps:
      - run: k6 run ./examples/${{ matrix.test }}Test.js
```

---

## 📚 Additional Resources

- [k6 Documentation](https://k6.io/docs/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [k6 Cloud](https://k6.io/cloud/)
- [k6 Extensions](https://k6.io/docs/extensions/)

---

## 🤝 Contributing

To add new workflows:
1. Create a new `.yml` file in `.github/workflows/`
2. Follow existing patterns
3. Test thoroughly
4. Document in this README
5. Submit PR

---

**Last Updated:** January 15, 2026  
**Status:** ✅ Production Ready
