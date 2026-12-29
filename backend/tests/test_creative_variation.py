import unittest
from app.services.creative_variation import creative_variation, fresh_seed


class CreativeVariationTests(unittest.TestCase):
    def test_account_seed_is_stable_and_private(self):
        account = "private-account-identifier"
        first = creative_variation(account, 123)
        self.assertEqual(first, creative_variation(account, 123))
        self.assertNotIn(account, first)

    def test_accounts_and_jobs_have_multiple_directions(self):
        self.assertGreater(len({creative_variation("account-a", i) for i in range(30)}), 8)
        self.assertGreater(len({creative_variation(f"account-{i}", 1) for i in range(30)}), 8)

    def test_fresh_seed_is_valid(self):
        seeds = [fresh_seed() for _ in range(20)]
        self.assertTrue(all(0 <= s < 2**32 for s in seeds))
        self.assertGreater(len(set(seeds)), 1)


if __name__ == "__main__":
    unittest.main()
