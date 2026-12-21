from pathlib import Path
import unittest


class MobileAdvancedPrivacyTests(unittest.TestCase):
    def test_bilingual_version_scoped_disclosure(self):
        page = (Path(__file__).resolve().parents[1] / 'privacy.html').read_text()
        for text in (
            'id="mobile-advanced-consent"',
            # 2.1.0: two switches, the regional rule, and what is sent before an answer.
            'version 2.1.0 and later',
            '2.1.0 及以後版本',
            '“Usage analytics” and “Send crash reports”',
            '「使用分析」與「傳送當機報告」',
            'no usage analytics events or crash reports are sent before you consent',
            '您在 Google 隱私表單中同意前，不會傳送使用分析事件或當機報告',
            'What is sent even before you answer the form',
            '回答表單前也會傳送的資料',
            'Google installation ID',
            'Google 安裝編號',
            'the second time you open the app at the earliest',
            '最早在您第二次開啟時',
            'the app registers for push only after you turn notifications on',
            '只有在您打開通知後，App 才會登記推播',
            'option contracts you look at in Options Explorer',
            'are checked on your phone',
            '在手機上檢查',
            # Versions before 2.1.0 are still installed.
            'Versions before 2.1.0',
            '2.1.0 以前的版本',
            'Optional detailed usage analytics',
            '選擇性詳細使用分析',
            'limited measurement signals',
            '有限的衡量訊號',
        ):
            self.assertIn(text, page)
        for wrong in (
            'the stock apps do not use Firebase Analytics',
            # The installation ID is registered before the answer, so these are never true.
            'nothing is sent before you consent',
            '同意前完全不送出',
            '同意前什麼都不送',
            'users/{uid}',
            # Old promises nothing in the apps or on the server keeps (Owner 2026-12-15).
            'Gemini',
            '3 years',
            '3 年',
            'one-time prompt',
            '一次性提示',
            'push_log',
        ):
            self.assertNotIn(wrong, page)

    def test_push_purchases_disclosure_matches_shipped_apps(self):
        page = (Path(__file__).resolve().parents[1] / 'privacy.html').read_text()
        for text in (
            'id="mobile-push-purchases"',
            'on by default',
            '預設開啟',
            'Google FCM token',
            'Google FCM',
            'RevenueCat App User ID',
            'RevenueCat 匿名 App User ID',
            'data.dappgo.com',
            'signed trial pass',
            'Firebase Crashlytics',
            'DappGo News',
        ):
            self.assertIn(text, page)
        for stale in (
            'remain paused in the new TW Stocks / US Stocks versions',
            '仍暫停',
            'if paid subscriptions launch',
            'Paid Features (future)',
            '訂閱與付費（未來）',
            'do not initialize or request advertising',
            'Upcoming iOS research apps',
        ):
            self.assertNotIn(stale, page)
        self.assertNotIn('股票 App 不使用 Firebase Analytics', page)


if __name__ == '__main__':
    unittest.main()
