<?php

const BDT_GRAPHQL_MAX_NODES = 1000;
const BDT_GRAPHQL_DEFAULT_PAGE_SIZE = 10;

add_filter('graphql_is_batch_queries_enabled', '__return_false');

function bdt_nodes_in_plain_field($nodes_inside)
{
    return $nodes_inside;
}

function bdt_nodes_in_single_node_field($nodes_inside)
{
    return 1 + $nodes_inside;
}

function bdt_nodes_in_connection($nodes_inside, $args)
{
    $page_size = ($args['first'] ?? 0) ?: ($args['last'] ?? 0) ?: BDT_GRAPHQL_DEFAULT_PAGE_SIZE;

    return $page_size * (1 + $nodes_inside);
}

add_filter('graphql_field_definition', function ($field, $type_name) {
    if (!$field instanceof \GraphQL\Type\Definition\FieldDefinition) {
        return $field;
    }

    $is_connection = !empty($field->config['isConnectionField']);

    if ($is_connection && empty($field->config['oneToOne'])) {
        $field->complexityFn = 'bdt_nodes_in_connection';
    } elseif ($is_connection || $type_name === 'RootQuery') {
        $field->complexityFn = 'bdt_nodes_in_single_node_field';
    } else {
        $field->complexityFn = 'bdt_nodes_in_plain_field';
    }

    return $field;
}, 10, 2);

add_action('graphql_before_execute', function () {
    \GraphQL\Type\Introspection::typeNameMetaFieldDef()->complexityFn = 'bdt_nodes_in_plain_field';
});

add_filter('graphql_validation_rules', function ($rules) {
    $rules['node_limit'] = new \GraphQL\Validator\Rules\QueryComplexity(BDT_GRAPHQL_MAX_NODES);

    return $rules;
});
