import unittest

class Fixture(unittest.TestCase):
    def test_success(self):
        self.assertEqual("fixture", "fixture")

    @unittest.skip("synthetic skipped case")
    def test_skipped(self):
        self.fail("not executed")

    @unittest.expectedFailure
    def test_known_failure(self):
        self.fail("synthetic expected failure")

    @unittest.expectedFailure
    def test_unexpected_success(self):
        self.assertTrue(True)

result = unittest.TestResult()
unittest.defaultTestLoader.loadTestsFromTestCase(Fixture).run(result)
assert result.testsRun == 4
assert len(result.skipped) == len(result.expectedFailures) == len(result.unexpectedSuccesses) == 1
assert not result.errors and not result.failures and not result.wasSuccessful()
passed = result.testsRun - len(result.skipped) - len(result.expectedFailures) - len(result.unexpectedSuccesses)
assert passed == 1
print("pass=1 skip=1 expectedFailure=1 unexpectedSuccess=1")
