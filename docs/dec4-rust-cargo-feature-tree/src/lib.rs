#[test]
fn extra_is_visible_through_the_direct_edge() {
    assert!(fixture_leaf::extra_enabled());
    assert!(fixture_adapter::uses_extra());
}
