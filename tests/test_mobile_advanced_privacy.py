from pathlib import Path
import unittest


class MobileAdvancedPrivacyTests(unittest.TestCase):
    def test_bilingual_version_scoped_disclosure(self):
        page = (Path(__file__).resolve().parents[1] / 'privacy.html').read_text()
        for text in (
            'id="mobile-advanced-consent"',
            'Optional detailed usage analytics',
            '選擇性詳細使用分析',
            'limited measurement signals',
            '有限的衡量訊號',
            'all four consent purposes denied by default',
            'does not grant ad storage',
            'without a separate migration flow',
            'analytics stays off until you consent',
            '分析在您於 Google 隱私提示（UMP）中同意前一律維持關閉',
            'turning the switch off in Settings always takes priority',
            '在設定關閉此開關一律優先生效',
            'crash reports follow the same switch and, in the EEA, the UK and Switzerland, the same consent',
            '當機報告依同一開關，在歐洲經濟區、英國與瑞士也須同樣先取得您的同意',
        ):
            self.assertIn(text, page)
        self.assertNotIn('the stock apps do not use Firebase Analytics', page)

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
