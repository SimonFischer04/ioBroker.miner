const connection_tests = require('./connection_tests');
const help_tests = require('./help_tests');

exports.runTests = function (suite) {
    connection_tests.runTests(suite);
    help_tests.runTests(suite);
};
