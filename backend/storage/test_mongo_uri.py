from django.test import TestCase, override_settings
from pymongo.uri_parser import parse_uri

from config.mongo_uri import encode_mongo_uri
from storage import docstore


class MongoUriTests(TestCase):
    def test_special_characters_are_encoded(self):
        parsed = parse_uri(encode_mongo_uri("mongodb://app:p@ss:w/rd#1@localhost:27017/?appName=x"))
        self.assertEqual(parsed["password"], "p@ss:w/rd#1")

    def test_encoded_and_plain_values_stay_the_same(self):
        for uri in ("", "mongodb://localhost:27017", "mongodb://app:p%40ss@localhost:27017"):
            self.assertEqual(encode_mongo_uri(uri), uri)

    @override_settings(MONGODB_URI="http://not-mongo")
    def test_bad_address_falls_back(self):
        docstore._client = None
        self.assertIsNone(docstore.get_mongo_client())
